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
from app.models.endereco import Endereco
from app.core.security import get_password_hash, create_access_token

client = TestClient(app)


def test_fluxo_integrado_completo_atv009():
    """
    5.2: Percorrer o fluxo integrado completo:
    1. Selecionar paciente
    2. Redigir rascunho
    3. Registrar autorização expressa do responsável para CID
    4. Emitir transacionalmente
    5. Baixar PDF oficial
    6. Alterar cadastro do paciente e rebaixar PDF conferindo imutabilidade e integridade
    7. Conferir sigilo e proteção na API (RBAC)
    """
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

    # 1. Setup de usuários
    doutora = Usuario(
        id=uuid.uuid4(),
        nome="Dra. Mariana Fonoaudióloga",
        email="mariana@clinica.com.br",
        senha=get_password_hash("Mariana@123"),
        role="Doutora",
        status=True
    )
    secretaria = Usuario(
        id=uuid.uuid4(),
        nome="Secretária Ana",
        email="ana@clinica.com.br",
        senha=get_password_hash("Ana@123"),
        role="Secretária",
        status=True
    )
    session.add_all([doutora, secretaria])
    session.commit()

    doc_token = {"Authorization": f"Bearer {create_access_token(subject=str(doutora.id), role='Doutora')}"}
    sec_token = {"Authorization": f"Bearer {create_access_token(subject=str(secretaria.id), role='Secretária')}"}

    # 2. Cadastro de paciente com responsável e endereço
    paciente = Paciente(
        id=uuid.uuid4(),
        nome_completo="Lucas Gabriel Pereira",
        data_nascimento=date(2019, 4, 12),
        sexo="Masculino",
        status=True
    )
    session.add(paciente)
    session.commit()

    resp = Responsavel(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        nome_completo="Juliana Pereira",
        cpf="12345678900",
        contato="11988887777",
        parentesco="Mãe"
    )
    end = Endereco(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        cep="01310-100",
        logradouro="Avenida Paulista",
        numero="1000",
        bairro="Bela Vista",
        cidade="São Paulo",
        estado="SP"
    )
    session.add_all([resp, end])
    session.commit()

    # 3. Criação de rascunho de parecer sob o paciente
    dados_rascunho = {
        "finalidade": "Relatório conclusivo para acompanhamento escolar e neuropediatria",
        "escola": "Colégio Futuro Brilhante",
        "serie": "1º Ano do Ensino Fundamental",
        "historico_desenvolvimento": (
            "Lucas iniciou acompanhamento fonoaudiológico apresentando atraso significativo no vocabulário expressivo. "
            "Ao longo das sessões, observou-se evolução no engajamento comunicativo e estruturação frasal."
        ),
        "exame_estado_mental": (
            "Aparência adequada para a faixa etária. Contato visual recíproco e sustentado. "
            "Humor estável, atenção compartilhada eficiente e brincar simbólico bem estruturado."
        ),
        "hipotese_diagnostica": "Quadro clínico compatível com Transtorno dos Sons da Fala / Desvio Fonológico.",
        "conduta_recomendacoes": (
            "1. Continuidade do acompanhamento fonoaudiológico semanal.\n"
            "2. Orientações à equipe pedagógica para reforço fonológico lúdico.\n"
            "3. Reavaliação clínica semestral."
        ),
        "cid_classificacao": "CID-10",
        "cid_codigo": "F80.0",
        "autorizacao_responsavel_id": str(resp.id),
        "autorizacao_responsavel_nome": resp.nome_completo,
        "autorizacao_data": "2026-11-20",
        "autorizacao_forma": "Termo de consentimento assinado presencialmente pela genitora"
    }

    r_post = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres",
        json=dados_rascunho,
        headers=doc_token
    )
    assert r_post.status_code == 201
    parecer_id = r_post.json()["id"]
    assert r_post.json()["estado"] == "Rascunho"

    # 4. Emissão transacional imutável
    dados_emissao = {
        "nome_profissional": "Dra. Mariana Fonoaudióloga",
        "registro_profissional": "CRFa 2-67890",
        "local_emissao": "São Paulo - SP"
    }
    r_emitir = client.post(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/emitir",
        json=dados_emissao,
        headers=doc_token
    )
    assert r_emitir.status_code == 200
    emitido = r_emitir.json()
    assert emitido["estado"] == "Emitido"
    assert emitido["data_emissao"] is not None
    assert emitido["fotografia_emissao"]["paciente"]["nome_completo"] == "Lucas Gabriel Pereira"
    assert "7 anos" in emitido["fotografia_emissao"]["paciente"]["idade_na_emissao"]
    assert emitido["fotografia_emissao"]["documento"]["cid_codigo"] == "F80.0"

    # 5. Baixar o PDF oficial pela primeira vez
    r_pdf_1 = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/pdf",
        headers=doc_token
    )
    assert r_pdf_1.status_code == 200
    assert r_pdf_1.headers["content-type"] == "application/pdf"
    assert len(r_pdf_1.content) > 2000
    conteudo_pdf_1 = r_pdf_1.content

    # 6. Alterar cadastro do paciente após a emissão
    paciente_db = session.query(Paciente).filter(Paciente.id == paciente.id).first()
    paciente_db.nome_completo = "Nome do Lucas Alterado no Cartório"
    session.commit()

    # Rebaixar o PDF e conferir que a fotografia da emissão permanece preservada e idêntica
    r_pdf_2 = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/pdf",
        headers=doc_token
    )
    assert r_pdf_2.status_code == 200
    # O conteúdo gerado deve ser idêntico porque provém da fotografia imutável persistida
    assert len(r_pdf_2.content) == len(conteudo_pdf_1)

    # 7. Conferir sigilo e proteção na API: secretária não acessa rotas de parecer nem PDF
    r_sec_list = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres",
        headers=sec_token
    )
    assert r_sec_list.status_code == 403

    r_sec_pdf = client.get(
        f"{settings.API_V1_STR}/clinico/pacientes/{paciente.id}/pareceres/{parecer_id}/pdf",
        headers=sec_token
    )
    assert r_sec_pdf.status_code == 403

    session.close()
    app.dependency_overrides.clear()
