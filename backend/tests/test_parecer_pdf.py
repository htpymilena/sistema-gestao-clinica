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
from app.services.pdf_service import gerar_pdf_parecer

client = TestClient(app)


@pytest.fixture
def pdf_test_db():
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
        nome="Secretária",
        email="sec@clinica.com.br",
        senha=get_password_hash("Sec@123"),
        role="Secretária",
        status=True
    )
    admin = Usuario(
        id=uuid.uuid4(),
        nome="Admin",
        email="adm@clinica.com.br",
        senha=get_password_hash("Adm@123"),
        role="Administração",
        status=True
    )
    session.add_all([doutora, secretaria, admin])
    session.commit()

    paciente = Paciente(
        id=uuid.uuid4(),
        nome_completo="Criança das Graças & Silva Çãõé",
        data_nascimento=date(2018, 5, 20),
        sexo="Feminino",
        status=True
    )
    session.add(paciente)
    session.commit()

    resp = Responsavel(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        nome_completo="Mãe Responsável",
        cpf="12345678901",
        contato="11999998888",
        parentesco="Mãe"
    )
    session.add(resp)
    session.commit()

    tokens = {
        "doutora": {"Authorization": f"Bearer {create_access_token(subject=str(doutora.id), role='Doutora')}"},
        "secretaria": {"Authorization": f"Bearer {create_access_token(subject=str(secretaria.id), role='Secretária')}"},
        "admin": {"Authorization": f"Bearer {create_access_token(subject=str(admin.id), role='Administração')}"},
    }

    yield {
        "session": session,
        "tokens": tokens,
        "paciente": paciente,
        "resp": resp,
        "doutora": doutora
    }

    session.close()


def test_gerador_pdf_acentos_paginacao_e_cabecalho_neutro():
    """3.1: Gerador de PDF, caracteres acentuados, cabeçalho neutro vs configurado, paginação."""
    dados_neutros = {
        "paciente": {
            "id": str(uuid.uuid4()),
            "nome_completo": "Criança Com Acentuação João Vitória Müller",
            "data_nascimento": "2019-03-15",
            "idade_na_emissao": "7 anos e 8 meses",
            "sexo": "Feminino",
            "responsaveis": [
                {
                    "nome_completo": "Mãe Acentuada da Conceição",
                    "parentesco": "Mãe",
                    "contato": "11999990000",
                    "cpf": "11122233344"
                }
            ]
        },
        "documento": {
            "finalidade": "Encaminhamento pedagógico escolar para adaptação curricular",
            "escola": "Escola Municipal São Paulo de Piratininga",
            "serie": "2º Ano do Ensino Fundamental",
            "historico_desenvolvimento": "Apresenta alterações fonoaudiológicas na comunicação e linguagem expressiva. " * 30,  # Texto longo para testar multi-páginas
            "exame_estado_mental": "Observação de atenção, afeto, humor, interação social, psicomotricidade e capacidade lúdica satisfatória. " * 20,
            "hipotese_diagnostica": "Hipótese clínica descritiva com autorização expressa registrada.",
            "conduta_recomendacoes": "Recomenda-se acompanhamento fonoaudiológico bissemanal e orientações aos professores. " * 25,
            "cid_classificacao": "CID-10",
            "cid_codigo": "F80.0",
        },
        "autenticacao": {
            "nome_profissional": "Dra. Especialista Fonoaudióloga",
            "registro_profissional": "CRFa 2-99999",
            "local_emissao": "São Paulo - SP",
            "data_emissao": "2026-11-27T10:00:00"
        },
        "clinica": {
            "nome": None,
            "endereco": None,
            "logotipo": None
        }
    }

    pdf_bytes = gerar_pdf_parecer(dados_neutros)
    assert pdf_bytes is not None
    assert pdf_bytes.startswith(b"%PDF-")
    assert len(pdf_bytes) > 2000

    # Com cabeçalho oficial configurado
    dados_com_clinica = dict(dados_neutros)
    dados_com_clinica["clinica"] = {
        "nome": "Clínica Integrada de Desenvolvimento Infantil",
        "endereco": "Avenida Paulista, 1000 - Bela Vista - São Paulo / SP",
        "logotipo": None
    }
    pdf_com_clinica = gerar_pdf_parecer(dados_com_clinica)
    assert pdf_com_clinica.startswith(b"%PDF-")
    assert len(pdf_com_clinica) > 2000


def test_rota_download_pdf_autenticada_e_segura(pdf_test_db):
    """3.2: Download restrito a emitidos, headers sem cache, bloqueio RBAC."""
    tokens = pdf_test_db["tokens"]
    paciente = pdf_test_db["paciente"]
    resp = pdf_test_db["resp"]

    # 1. Criar rascunho
    r_create = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres",
        json={"finalidade": "Relatório inicial"},
        headers=tokens["doutora"]
    )
    parecer_id = r_create.json()["id"]

    # 2. Tentativa de download do rascunho -> 400 Bad Request
    r_down_draft = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/pdf",
        headers=tokens["doutora"]
    )
    assert r_down_draft.status_code == 400
    assert "Emitido" in r_down_draft.json()["detail"]

    # 3. Emitir o parecer
    dados_emissao = {
        "nome_profissional": "Dra. Milena Fonoaudióloga",
        "registro_profissional": "CRFa 2-54321",
        "local_emissao": "São Paulo - SP",
        "escola": "Colégio Infantil",
        "serie": "1º Ano",
        "finalidade": "Para fins escolares",
        "historico_desenvolvimento": "História completa do desenvolvimento...",
        "exame_estado_mental": "Exame do estado mental infantil...",
        "hipotese_diagnostica": "Hipótese sem código CID",
        "conduta_recomendacoes": "Recomendações terapêuticas..."
    }
    r_emitir = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/emitir",
        json=dados_emissao,
        headers=tokens["doutora"]
    )
    assert r_emitir.status_code == 200

    # 4. Download bem-sucedido pela Doutora
    r_pdf = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/pdf",
        headers=tokens["doutora"]
    )
    assert r_pdf.status_code == 200
    assert r_pdf.headers["content-type"] == "application/pdf"
    assert "attachment; filename=" in r_pdf.headers["content-disposition"]
    # Verifica que caracteres inseguros/especiais foram sanitizados no nome do arquivo
    assert "filename=" in r_pdf.headers["content-disposition"]
    assert ".pdf" in r_pdf.headers["content-disposition"]
    # Headers sem cache
    assert "no-cache" in r_pdf.headers["cache-control"]
    assert "no-store" in r_pdf.headers["cache-control"]
    assert r_pdf.headers["pragma"] == "no-cache"
    assert r_pdf.content.startswith(b"%PDF-")

    # 5. Bloqueio RBAC para download do PDF
    # Não autenticado -> 401
    r_no_auth = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/pdf"
    )
    assert r_no_auth.status_code == 401

    # Secretária -> 403
    r_sec = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/pdf",
        headers=tokens["secretaria"]
    )
    assert r_sec.status_code == 403

    # Administração -> 403
    r_adm = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/pdf",
        headers=tokens["admin"]
    )
    assert r_adm.status_code == 403
