import uuid
from datetime import datetime, date
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.config import settings
from app.core.database import get_db
from app.models.base import BaseEntity
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.responsavel import Responsavel
from app.models.parecer_conclusivo import ParecerConclusivo
from app.core.security import get_password_hash, create_access_token

client = TestClient(app)


@pytest.fixture
def test_db():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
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

    # Usuários com diferentes perfis
    doutora = Usuario(
        id=uuid.uuid4(),
        nome="Dra. Fonoaudióloga",
        email="doutora@clinica.com.br",
        senha=get_password_hash("Doutora@123"),
        role="Doutora",
        status=True
    )
    secretaria = Usuario(
        id=uuid.uuid4(),
        nome="Secretária Recepção",
        email="secretaria@clinica.com.br",
        senha=get_password_hash("Secretaria@123"),
        role="Secretária",
        status=True
    )
    admin = Usuario(
        id=uuid.uuid4(),
        nome="Admin Sistema",
        email="admin@clinica.com.br",
        senha=get_password_hash("Admin@123"),
        role="Administração",
        status=True
    )
    session.add_all([doutora, secretaria, admin])
    session.commit()

    # Pacientes
    paciente1 = Paciente(
        id=uuid.uuid4(),
        nome_completo="Criança Teste Um",
        data_nascimento=date(2018, 6, 20),
        sexo="Masculino",
        status=True
    )
    paciente2 = Paciente(
        id=uuid.uuid4(),
        nome_completo="Criança Teste Dois",
        data_nascimento=date(2019, 1, 10),
        sexo="Feminino",
        status=True
    )
    session.add_all([paciente1, paciente2])
    session.commit()

    # Responsável de paciente1
    resp1 = Responsavel(
        id=uuid.uuid4(),
        paciente_id=paciente1.id,
        nome_completo="Mãe da Criança Um",
        cpf="12345678901",
        contato="11999998888",
        parentesco="Mãe"
    )
    session.add(resp1)
    session.commit()

    tokens = {
        "doutora": {"Authorization": f"Bearer {create_access_token(subject=str(doutora.id), role='Doutora')}"},
        "secretaria": {"Authorization": f"Bearer {create_access_token(subject=str(secretaria.id), role='Secretária')}"},
        "admin": {"Authorization": f"Bearer {create_access_token(subject=str(admin.id), role='Administração')}"},
    }

    yield {
        "session": session,
        "tokens": tokens,
        "doutora": doutora,
        "secretaria": secretaria,
        "admin": admin,
        "paciente1": paciente1,
        "paciente2": paciente2,
        "resp1": resp1
    }

    session.close()


def test_parecer_rascunhos_crud_e_vinculos(test_db):
    """2.1: Implementar criação, listagem, consulta e edição de rascunhos sob o paciente."""
    tokens = test_db["tokens"]
    p1 = test_db["paciente1"]
    p2 = test_db["paciente2"]

    # 1. Criação de rascunho 1 para paciente1
    payload1 = {
        "finalidade": "Relatório para a coordenação pedagógica escolar",
        "escola": "Colégio Saber",
        "serie": "1º Ano",
        "historico_desenvolvimento": "Apresenta queixa de trocas fonológicas na fala.",
        "exame_estado_mental": "Adequado engajamento e contato visual.",
        "hipotese_diagnostica": "Desvio fonológico moderado.",
        "conduta_recomendacoes": "Estimulação fonoaudiológica contínua."
    }
    r_create = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres",
        json=payload1,
        headers=tokens["doutora"]
    )
    assert r_create.status_code == 201
    parecer1_id = r_create.json()["id"]
    assert r_create.json()["estado"] == "Rascunho"
    assert r_create.json()["paciente_id"] == str(p1.id)

    # Criação de rascunho 2 para paciente1
    payload2 = {
        "finalidade": "Avaliação clínica de segundo ciclo",
        "escola": "Colégio Saber",
        "serie": "1º Ano"
    }
    r_create2 = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres",
        json=payload2,
        headers=tokens["doutora"]
    )
    assert r_create2.status_code == 201
    parecer2_id = r_create2.json()["id"]

    # 2. Listagem de pareceres sob paciente1
    r_list = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres",
        headers=tokens["doutora"]
    )
    assert r_list.status_code == 200
    itens = r_list.json()
    assert len(itens) == 2
    ids = [item["id"] for item in itens]
    assert parecer1_id in ids
    assert parecer2_id in ids

    # Listagem de pareceres sob paciente2 (vazia)
    r_list2 = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{p2.id}/pareceres",
        headers=tokens["doutora"]
    )
    assert r_list2.status_code == 200
    assert len(r_list2.json()) == 0

    # Listagem para paciente inexistente -> 404
    r_list_fake = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{uuid.uuid4()}/pareceres",
        headers=tokens["doutora"]
    )
    assert r_list_fake.status_code == 404

    # 3. Consulta de rascunho específico
    r_get = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer1_id}",
        headers=tokens["doutora"]
    )
    assert r_get.status_code == 200
    assert r_get.json()["finalidade"] == "Relatório para a coordenação pedagógica escolar"

    # Consulta com vínculo incorreto: parecer1_id sob paciente2 -> 404
    r_get_wrong = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{p2.id}/pareceres/{parecer1_id}",
        headers=tokens["doutora"]
    )
    assert r_get_wrong.status_code == 404

    # 4. Edição de rascunho
    payload_edit = {
        "finalidade": "Finalidade atualizada",
        "escola": "Nova Escola",
        "serie": "2º Ano",
        "historico_desenvolvimento": "Texto atualizado de história clínica",
        "exame_estado_mental": "Texto atualizado de estado mental",
        "hipotese_diagnostica": "Hipótese atualizada",
        "conduta_recomendacoes": "Conduta atualizada"
    }
    r_put = client.put(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer1_id}",
        json=payload_edit,
        headers=tokens["doutora"]
    )
    assert r_put.status_code == 200
    assert r_put.json()["finalidade"] == "Finalidade atualizada"
    assert r_put.json()["escola"] == "Nova Escola"

    # Tentativa de editar com vínculo incorreto -> 404
    r_put_wrong = client.put(
        f"{settings.API_V1_STR}/clinico/pacientes/{p2.id}/pareceres/{parecer1_id}",
        json=payload_edit,
        headers=tokens["doutora"]
    )
    assert r_put_wrong.status_code == 404


def test_emissao_transacional_e_fotografia_imutavel(test_db):
    """2.2: Implementar emissão transacional com conferência e fotografia imutável."""
    tokens = test_db["tokens"]
    p1 = test_db["paciente1"]
    resp1 = test_db["resp1"]

    # Criação de rascunho incompleto
    r_create = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres",
        json={"finalidade": "Para fins judiciais"},
        headers=tokens["doutora"]
    )
    parecer_id = r_create.json()["id"]

    # 1. Tentativa de emissão com campos clínicos e escolares faltantes -> 422
    r_emitir_fail = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer_id}/emitir",
        json={
            "nome_profissional": "Dra. Fonoaudióloga",
            "registro_profissional": "CRFa 2-12345"
        },
        headers=tokens["doutora"]
    )
    assert r_emitir_fail.status_code == 422
    assert "obrigatórios" in r_emitir_fail.json()["detail"]

    # 2. Tentativa de emissão com CID sem autorização completa -> 422
    r_emitir_cid_fail = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer_id}/emitir",
        json={
            "nome_profissional": "Dra. Fonoaudióloga",
            "registro_profissional": "CRFa 2-12345",
            "escola": "Escola ABC",
            "serie": "1º Ano",
            "finalidade": "Relatório",
            "historico_desenvolvimento": "Histórico...",
            "exame_estado_mental": "Exame...",
            "hipotese_diagnostica": "Hipótese...",
            "conduta_recomendacoes": "Conduta...",
            "cid_codigo": "F80.0"  # falta classificacao e autorizacao
        },
        headers=tokens["doutora"]
    )
    assert r_emitir_cid_fail.status_code == 422

    # 3. Emissão bem-sucedida completa
    dados_emissao = {
        "nome_profissional": "Dra. Fonoaudióloga Silva",
        "registro_profissional": "CRFa 2-12345",
        "local_emissao": "São Paulo - SP",
        "escola": "Escola Primeiros Passos",
        "serie": "1º Ano EF",
        "finalidade": "Encaminhamento para equipe multidisciplinar",
        "historico_desenvolvimento": "Criança trazida pelos pais com histórico de atraso de fala.",
        "exame_estado_mental": "Aparência cuidada, bom contato visual e colaboração nas tarefas lúdicas.",
        "hipotese_diagnostica": "Transtorno da linguagem expressiva.",
        "conduta_recomendacoes": "Orientação à escola para adaptações fonológicas e fonoterapia 2x por semana.",
        "cid_classificacao": "CID-10",
        "cid_codigo": "F80.1",
        "autorizacao_responsavel_id": str(resp1.id),
        "autorizacao_responsavel_nome": resp1.nome_completo,
        "autorizacao_data": "2026-11-20",
        "autorizacao_forma": "Termo de consentimento livre e esclarecido assinado"
    }
    r_emitir = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer_id}/emitir",
        json=dados_emissao,
        headers=tokens["doutora"]
    )
    assert r_emitir.status_code == 200
    emitido = r_emitir.json()
    assert emitido["estado"] == "Emitido"
    assert emitido["data_emissao"] is not None
    assert emitido["fotografia_emissao"] is not None

    foto = emitido["fotografia_emissao"]
    assert foto["paciente"]["nome_completo"] == "Criança Teste Um"
    assert "anos" in foto["paciente"]["idade_na_emissao"]
    assert len(foto["paciente"]["responsaveis"]) == 1
    assert foto["paciente"]["responsaveis"][0]["nome_completo"] == "Mãe da Criança Um"
    assert foto["documento"]["cid_codigo"] == "F80.1"
    assert foto["autenticacao"]["nome_profissional"] == "Dra. Fonoaudióloga Silva"
    assert foto["autenticacao"]["registro_profissional"] == "CRFa 2-12345"

    # 4. Tentativa de editar após emitido -> 400 Bad Request
    r_edit_after = client.put(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer_id}",
        json={"finalidade": "Tentativa de alteração pós-emissão"},
        headers=tokens["doutora"]
    )
    assert r_edit_after.status_code == 400
    assert "imutáveis" in r_edit_after.json()["detail"]

    # 5. Tentativa de reemitir parecer já emitido -> 400
    r_reemitir = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer_id}/emitir",
        json=dados_emissao,
        headers=tokens["doutora"]
    )
    assert r_reemitir.status_code == 400

    # 6. Alteração cadastral posterior não afeta a fotografia da emissão
    session = test_db["session"]
    paciente_db = session.query(Paciente).filter(Paciente.id == p1.id).first()
    paciente_db.nome_completo = "Nome Alterado Posteriormente"
    session.commit()

    r_consult_again = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer_id}",
        headers=tokens["doutora"]
    )
    assert r_consult_again.status_code == 200
    # A fotografia gravada na emissão preserva o nome original imutável
    assert r_consult_again.json()["fotografia_emissao"]["paciente"]["nome_completo"] == "Criança Teste Um"


def test_rbac_protection_rotas_parecer(test_db):
    """2.3: Proteger todas as rotas com require_role(['Doutora']), sem texto clínico vazado."""
    tokens = test_db["tokens"]
    p1 = test_db["paciente1"]
    parecer_fake_id = uuid.uuid4()

    rotas = [
        ("GET", f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres", None),
        ("POST", f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres", {"finalidade": "Teste"}),
        ("GET", f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer_fake_id}", None),
        ("PUT", f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer_fake_id}", {"finalidade": "Teste"}),
        ("POST", f"{settings.API_V1_STR}/clinico/pacientes/{p1.id}/pareceres/{parecer_fake_id}/emitir", {
            "nome_profissional": "Dra",
            "registro_profissional": "123"
        }),
    ]

    for metodo, url, payload in rotas:
        # Sem autenticação -> 401
        if metodo == "GET":
            r_no_auth = client.get(url)
            r_sec = client.get(url, headers=tokens["secretaria"])
            r_adm = client.get(url, headers=tokens["admin"])
        elif metodo == "POST":
            r_no_auth = client.post(url, json=payload)
            r_sec = client.post(url, json=payload, headers=tokens["secretaria"])
            r_adm = client.post(url, json=payload, headers=tokens["admin"])
        elif metodo == "PUT":
            r_no_auth = client.put(url, json=payload)
            r_sec = client.put(url, json=payload, headers=tokens["secretaria"])
            r_adm = client.put(url, json=payload, headers=tokens["admin"])

        assert r_no_auth.status_code == 401, f"Falha na proteção 401 para {metodo} {url}"
        assert r_sec.status_code == 403, f"Falha na proteção 403 Secretária para {metodo} {url}"
        assert r_adm.status_code == 403, f"Falha na proteção 403 Administração para {metodo} {url}"

        # Assegurar que nenhum texto clínico vaza nas respostas de erro
        for resp in [r_no_auth, r_sec, r_adm]:
            assert "historico_desenvolvimento" not in resp.text
            assert "exame_estado_mental" not in resp.text
            assert "hipotese_diagnostica" not in resp.text
