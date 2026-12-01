import copy
import uuid
from datetime import date
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_password_hash, create_access_token
from app.models.base import BaseEntity
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.responsavel import Responsavel
from app.models.auditoria_exportacao import AuditoriaExportacao
from app.services.fhir_service import gerar_bundle_fhir_parecer, validate_fhir_bundle

client = TestClient(app)


def _gerar_cns_valido(base14: str = "89800000000001") -> str:
    for dv in range(10):
        cand = f"{base14}{dv}"
        if sum(int(cand[i]) * (15 - i) for i in range(15)) % 11 == 0:
            return cand
    raise AssertionError("Falha ao gerar CNS sintético")


def _gerar_cpf_valido(base9: str = "111444777") -> str:
    s1 = sum(int(base9[i]) * (10 - i) for i in range(9))
    d1 = 0 if (s1 * 10) % 11 in (10, 11) else (s1 * 10) % 11
    b10 = f"{base9}{d1}"
    s2 = sum(int(b10[i]) * (11 - i) for i in range(10))
    d2 = 0 if (s2 * 10) % 11 in (10, 11) else (s2 * 10) % 11
    return f"{b10}{d2}"


@pytest.fixture
def test_db():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    BaseEntity.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    session = TestingSessionLocal()

    cns_doutora = _gerar_cns_valido("89800000000002")
    doutora = Usuario(
        id=uuid.uuid4(),
        nome="Dra. Fictícia Teste",
        email="doutora_fhir@clinica.com.br",
        senha=get_password_hash("Doutora@123"),
        role="Doutora",
        cns=cns_doutora,
        cbo="223810",
        status=True,
    )
    secretaria = Usuario(
        id=uuid.uuid4(),
        nome="Secretária Teste",
        email="secretaria_fhir@clinica.com.br",
        senha=get_password_hash("Secretaria@123"),
        role="Secretária",
        status=True,
    )
    admin = Usuario(
        id=uuid.uuid4(),
        nome="Admin Teste",
        email="admin_fhir@clinica.com.br",
        senha=get_password_hash("Admin@123"),
        role="Administração",
        status=True,
    )
    session.add_all([doutora, secretaria, admin])
    session.commit()

    yield {
        "session": session,
        "doutora": doutora,
        "secretaria": secretaria,
        "admin": admin,
        "tokens": {
            "doutora": {
                "Authorization": f"Bearer {create_access_token(doutora.id, doutora.role, doutora.nome)}"
            },
            "secretaria": {
                "Authorization": f"Bearer {create_access_token(secretaria.id, secretaria.role, secretaria.nome)}"
            },
            "admin": {
                "Authorization": f"Bearer {create_access_token(admin.id, admin.role, admin.nome)}"
            },
        },
    }

    session.close()
    app.dependency_overrides.clear()


def test_profissional_cns_cbo_opcionais_e_validacao(test_db):
    headers_admin = test_db["tokens"]["admin"]
    cns_novo = _gerar_cns_valido("89800000000003")

    # Criação com CNS e CBO válidos
    res_ok = client.post(
        f"{settings.API_V1_STR}/users",
        json={
            "nome": "Dra. Nova Fictícia",
            "email": "nova_pro@clinica.com.br",
            "senha": "Password123",
            "role": "Doutora",
            "cns": cns_novo,
            "cbo": "2515-10",
        },
        headers=headers_admin,
    )
    assert res_ok.status_code == 201
    data = res_ok.json()
    assert data["cbo"] == "251510"
    assert data["cns"].replace(" ", "") == cns_novo

    # Criação sem CNS/CBO continua válida (campos opcionais)
    res_sem = client.post(
        f"{settings.API_V1_STR}/users",
        json={
            "nome": "Secretária Sem CNS",
            "email": "sec_sem_cns@clinica.com.br",
            "senha": "Password123",
            "role": "Secretária",
        },
        headers=headers_admin,
    )
    assert res_sem.status_code == 201
    assert res_sem.json()["cns"] is None
    assert res_sem.json()["cbo"] is None

    # CNS inválido rejeitado
    res_bad_cns = client.post(
        f"{settings.API_V1_STR}/users",
        json={
            "nome": "Teste Inválido",
            "email": "invalido_cns@clinica.com.br",
            "senha": "Password123",
            "role": "Doutora",
            "cns": "123456789012345",
        },
        headers=headers_admin,
    )
    assert res_bad_cns.status_code == 422

    # CBO inválido rejeitado
    res_bad_cbo = client.post(
        f"{settings.API_V1_STR}/users",
        json={
            "nome": "Teste CBO Inválido",
            "email": "invalido_cbo@clinica.com.br",
            "senha": "Password123",
            "role": "Doutora",
            "cbo": "000000",
        },
        headers=headers_admin,
    )
    assert res_bad_cbo.status_code == 422


def test_paciente_cpf_e_cns_opcionais_e_validacao(test_db):
    headers_sec = test_db["tokens"]["secretaria"]
    cpf_pac = _gerar_cpf_valido("111444777")
    cns_pac = _gerar_cns_valido("89800000000004")

    payload_base = {
        "nome_completo": "Criança Sintética Alpha",
        "data_nascimento": "2019-04-12",
        "sexo": "Feminino",
        "cpf": cpf_pac,
        "cns": cns_pac,
        "endereco": {
            "cep": "01001-000",
            "logradouro": "Rua Exemplo",
            "numero": "10",
            "bairro": "Centro",
            "cidade": "São Paulo",
            "estado": "SP",
        },
        "responsaveis": [
            {
                "nome_completo": "Responsável Sintético",
                "cpf": _gerar_cpf_valido("529982247"),
                "contato": "(11) 99999-0000",
                "parentesco": "Mãe",
            }
        ],
    }

    res = client.post(f"{settings.API_V1_STR}/pacientes", json=payload_base, headers=headers_sec)
    assert res.status_code == 201
    created = res.json()
    assert created["cpf"] == f"{cpf_pac[:3]}.{cpf_pac[3:6]}.{cpf_pac[6:9]}-{cpf_pac[9:]}"
    assert created["cns"].replace(" ", "") == cns_pac

    # Rejeita CPF inválido no paciente
    bad_cpf = copy.deepcopy(payload_base)
    bad_cpf["cpf"] = "111.111.111-11"
    assert client.post(f"{settings.API_V1_STR}/pacientes", json=bad_cpf, headers=headers_sec).status_code == 422

    # Rejeita CNS inválido no paciente
    bad_cns = copy.deepcopy(payload_base)
    bad_cns["cns"] = "999999999999999"
    assert client.post(f"{settings.API_V1_STR}/pacientes", json=bad_cns, headers=headers_sec).status_code == 422


def test_anamnese_sinasc_e_determinantes_sociais_opcionais(test_db):
    headers_doc = test_db["tokens"]["doutora"]
    headers_sec = test_db["tokens"]["secretaria"]

    # Cria paciente sem CPF/CNS para testar que continuam opcionais
    res_pac = client.post(
        f"{settings.API_V1_STR}/pacientes",
        json={
            "nome_completo": "Criança Sintética Beta",
            "data_nascimento": "2020-08-10",
            "sexo": "Masculino",
            "endereco": {
                "cep": "01001-000",
                "logradouro": "Av Teste",
                "numero": "20",
                "bairro": "Centro",
                "cidade": "São Paulo",
                "estado": "SP",
            },
            "responsaveis": [
                {
                    "nome_completo": "Pai Sintético",
                    "cpf": _gerar_cpf_valido("529982247"),
                    "contato": "(11) 98888-1111",
                    "parentesco": "Pai",
                }
            ],
        },
        headers=headers_sec,
    )
    assert res_pac.status_code == 201
    pac_id = res_pac.json()["id"]

    # Salva anamnese com dados SINASC e DSS
    res_anamnese = client.put(
        f"{settings.API_V1_STR}/clinico/anamnese/{pac_id}",
        json={
            "escolaridade": "Pré-escola I",
            "tipo_parto": "Cesariana",
            "idade_gestacional": 38,
            "peso_nascer": 3180,
            "apgar_1min": 8,
            "apgar_5min": 9,
            "rede_apoio_familiar": "Pais e avós maternos presentes",
            "acesso_servicos_saude": "Transporte público regular até a UBS",
            "ubs_referencia": "UBS Exemplo Central",
        },
        headers=headers_doc,
    )
    assert res_anamnese.status_code == 200
    body = res_anamnese.json()
    assert body["idade_gestacional"] == 38
    assert body["peso_nascer"] == 3180
    assert body["apgar_1min"] == 8
    assert body["apgar_5min"] == 9
    assert body["ubs_referencia"] == "UBS Exemplo Central"
    assert body["rede_apoio_familiar"] == "Pais e avós maternos presentes"

    # Validação de faixa (Apgar > 10 deve falhar)
    res_bad = client.put(
        f"{settings.API_V1_STR}/clinico/anamnese/{pac_id}",
        json={"apgar_5min": 12},
        headers=headers_doc,
    )
    assert res_bad.status_code == 422


def test_parecer_cnes_contrarreferencia_fhir_integridade_e_auditoria(test_db, monkeypatch):
    headers_doc = test_db["tokens"]["doutora"]
    headers_sec = test_db["tokens"]["secretaria"]
    headers_admin = test_db["tokens"]["admin"]
    session = test_db["session"]

    monkeypatch.setattr(settings, "CLINICA_NOME", "Clínica Fictícia de Apoio")
    monkeypatch.setattr(settings, "CLINICA_ENDERECO", "Rua das Acácias, 100")
    monkeypatch.setattr(settings, "CLINICA_CNES", "2077485")

    cpf_pac = _gerar_cpf_valido("111444777")
    cns_pac = _gerar_cns_valido("89800000000005")

    res_pac = client.post(
        f"{settings.API_V1_STR}/pacientes",
        json={
            "nome_completo": "Paciente Fictício Gama",
            "data_nascimento": "2018-03-15",
            "sexo": "Masculino",
            "cpf": cpf_pac,
            "cns": cns_pac,
            "endereco": {
                "cep": "01001-000",
                "logradouro": "Rua das Flores",
                "numero": "55",
                "bairro": "Centro",
                "cidade": "São Paulo",
                "estado": "SP",
            },
            "responsaveis": [
                {
                    "nome_completo": "Responsável Gama",
                    "cpf": _gerar_cpf_valido("529982247"),
                    "contato": "(11) 97777-2222",
                    "parentesco": "Mãe",
                }
            ],
        },
        headers=headers_sec,
    )
    assert res_pac.status_code == 201
    pac = res_pac.json()
    pac_id = pac["id"]
    resp_id = pac["responsaveis"][0]["id"]

    # 1. Criar rascunho de contrarreferência para UBS/APS
    res_create = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{pac_id}/pareceres",
        json={
            "tipo_finalidade": "Contrarreferência para UBS/APS",
            "unidade_saude_referencia": "UBS Jardim Exemplo",
            "finalidade": "Contrarreferência clínica com plano terapêutico para acompanhamento conjunto na APS",
            "historico_desenvolvimento": "Acompanhamento fonoaudiológico em andamento.",
            "hipotese_diagnostica": "Transtorno específico do desenvolvimento da fala e da linguagem",
            "conduta_recomendacoes": "Manter estimulação de linguagem e retorno à UBS em 60 dias.",
            "cid_classificacao": "CID-10",
            "cid_codigo": "F80.0",
            "autorizacao_responsavel_id": resp_id,
            "autorizacao_data": "2026-11-30",
            "autorizacao_forma": "Termo assinado presencialmente",
        },
        headers=headers_doc,
    )
    assert res_create.status_code == 201
    parecer_id = res_create.json()["id"]
    assert res_create.json()["tipo_finalidade"] == "Contrarreferência para UBS/APS"
    assert res_create.json()["unidade_saude_referencia"] == "UBS Jardim Exemplo"

    # 2. Rascunho NÃO pode exportar FHIR
    res_fhir_rascunho = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{pac_id}/pareceres/{parecer_id}/fhir",
        headers=headers_doc,
    )
    assert res_fhir_rascunho.status_code == 400

    # 3. Emitir parecer
    res_emit = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{pac_id}/pareceres/{parecer_id}/emitir",
        json={
            "nome_profissional": "Dra. Fictícia Teste",
            "registro_profissional": "CRFa 2-99999",
            "local_emissao": "São Paulo - SP",
        },
        headers=headers_doc,
    )
    assert res_emit.status_code == 200
    emitido = res_emit.json()
    assert emitido["fotografia_emissao"]["clinica"]["cnes"] == "2077485"
    assert emitido["fotografia_emissao"]["paciente"]["cpf"] == pac["cpf"]
    assert emitido["fotografia_emissao"]["paciente"]["cns"] == pac["cns"]
    assert emitido["fotografia_emissao"]["autenticacao"]["cbo"] == "223810"

    # 4. Controle de acesso: sem token -> 401; Secretária / Admin -> 403
    assert client.get(f"{settings.API_V1_STR}/clinico/pacientes/{pac_id}/pareceres/{parecer_id}/fhir").status_code == 401
    assert client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{pac_id}/pareceres/{parecer_id}/fhir",
        headers=headers_sec,
    ).status_code == 403
    assert client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{pac_id}/pareceres/{parecer_id}/fhir",
        headers=headers_admin,
    ).status_code == 403

    # 5. Exportar PDF e FHIR com Doutora
    res_pdf = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{pac_id}/pareceres/{parecer_id}/pdf",
        headers=headers_doc,
    )
    assert res_pdf.status_code == 200
    assert res_pdf.content.startswith(b"%PDF-")

    res_fhir = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{pac_id}/pareceres/{parecer_id}/fhir",
        headers=headers_doc,
    )
    assert res_fhir.status_code == 200
    assert "application/fhir+json" in res_fhir.headers["content-type"]
    assert ".fhir.json" in res_fhir.headers["content-disposition"]

    bundle = res_fhir.json()
    assert bundle["resourceType"] == "Bundle"
    assert bundle["type"] == "document"
    resources = {e["resource"]["resourceType"]: e["resource"] for e in bundle["entry"]}
    assert set(resources.keys()) == {"Composition", "Patient", "Practitioner", "Organization", "Condition"}
    assert resources["Organization"]["identifier"][0]["value"] == "2077485"
    assert resources["Condition"]["code"]["coding"][0]["code"] == "F80.0"

    # 6. Integridade histórica: altera nome do paciente e CNES após emissão; FHIR deve manter o snapshot
    client.put(
        f"{settings.API_V1_STR}/pacientes/{pac_id}",
        json={"nome_completo": "Nome Alterado Pós Emissão"},
        headers=headers_sec,
    )
    monkeypatch.setattr(settings, "CLINICA_CNES", "9999999")

    res_fhir_pos = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{pac_id}/pareceres/{parecer_id}/fhir",
        headers=headers_doc,
    )
    assert res_fhir_pos.status_code == 200
    bundle_pos = res_fhir_pos.json()
    res_pos = {e["resource"]["resourceType"]: e["resource"] for e in bundle_pos["entry"]}
    assert res_pos["Patient"]["name"][0]["text"] == "Paciente Fictício Gama"
    assert res_pos["Organization"]["identifier"][0]["value"] == "2077485"

    # 7. Auditoria registrada no banco (1 PDF + 2 FHIR_R4)
    logs = session.query(AuditoriaExportacao).filter(
        AuditoriaExportacao.parecer_id == uuid.UUID(parecer_id)
    ).all()
    formatos = sorted(log.formato for log in logs)
    assert formatos == ["FHIR_R4", "FHIR_R4", "PDF"]
    assert all(log.perfil_usuario == "Doutora" for log in logs)


def test_validacao_bundle_fhir_rejeita_documento_corrompido():
    foto_valida = {
        "paciente": {
            "id": str(uuid.uuid4()),
            "nome_completo": "Paciente Sintético",
            "data_nascimento": "2019-01-01",
            "sexo": "Feminino",
            "responsaveis": [],
        },
        "documento": {
            "finalidade": "Contrarreferência para UBS/APS",
            "hipotese_diagnostica": "Observação clínica descritiva",
        },
        "autenticacao": {
            "nome_profissional": "Dra. Sintética",
            "registro_profissional": "CRFa 2-00001",
            "data_emissao": "2026-12-01T12:00:00",
        },
        "clinica": {"cnes": "2077485"},
    }
    bundle = gerar_bundle_fhir_parecer(str(uuid.uuid4()), foto_valida)
    validate_fhir_bundle(bundle)

    # Corrompe referência interna
    broken_ref = copy.deepcopy(bundle)
    broken_ref["entry"][0]["resource"]["subject"]["reference"] = "urn:uuid:inexistente"
    with pytest.raises(ValueError, match="referência não resolvida"):
        validate_fhir_bundle(broken_ref)

    # Corrompe CNES no Bundle
    broken_cnes = copy.deepcopy(bundle)
    for entry in broken_cnes["entry"]:
        if entry["resource"]["resourceType"] == "Organization":
            entry["resource"]["identifier"][0]["value"] = "0000000"
    with pytest.raises(ValueError, match="CNES inválido"):
        validate_fhir_bundle(broken_cnes)
