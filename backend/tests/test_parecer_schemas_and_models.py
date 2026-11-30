import uuid
from datetime import datetime, date
import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.models.base import BaseEntity
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.responsavel import Responsavel
from app.models.parecer_conclusivo import ParecerConclusivo
from app.schemas.parecer import (
    ParecerInput,
    ParecerEmitirInput,
    ParecerDetailResponse,
    ParecerListItemResponse,
)


@pytest.fixture
def memory_db():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )
    BaseEntity.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()


def test_parecer_model_persistence_and_legacy_reading(memory_db):
    """1.1: Verifica persistência do modelo expandido e leitura de registro legado."""
    # Criar paciente
    paciente = Paciente(
        id=uuid.uuid4(),
        nome_completo="Criança Teste",
        data_nascimento=date(2018, 5, 10),
        sexo="Feminino",
        status=True
    )
    # Criar responsável
    resp = Responsavel(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        nome_completo="Mãe da Criança",
        cpf="12345678901",
        contato="11999998888",
        parentesco="Mãe"
    )
    # Criar usuária Doutora
    doutora = Usuario(
        id=uuid.uuid4(),
        nome="Dra. Fonoaudióloga",
        email="doutora@clinica.com.br",
        senha="hash",
        role="Doutora",
        status=True
    )
    memory_db.add_all([paciente, resp, doutora])
    memory_db.commit()

    # 1. Simulação de registro legado (apenas corpo_texto e data_emissao)
    parecer_legado = ParecerConclusivo(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        corpo_texto="Texto integral do laudo clínico elaborado no modelo legado.",
        data_emissao=datetime(2025, 10, 15, 14, 0, 0),
        estado="Emitido"
    )
    memory_db.add(parecer_legado)
    memory_db.commit()

    # Leitura do registro anterior
    legado_db = memory_db.query(ParecerConclusivo).filter(ParecerConclusivo.id == parecer_legado.id).first()
    assert legado_db is not None
    assert legado_db.corpo_texto == "Texto integral do laudo clínico elaborado no modelo legado."
    assert legado_db.data_emissao == datetime(2025, 10, 15, 14, 0, 0)
    assert legado_db.estado == "Emitido"

    # 2. Criação de parecer moderno expandido
    parecer_novo = ParecerConclusivo(
        id=uuid.uuid4(),
        paciente_id=paciente.id,
        usuario_id=doutora.id,
        estado="Rascunho",
        escola="Escola Infantil Futuro",
        serie="1º Ano do Ensino Fundamental",
        finalidade="Encaminhamento para avaliação multidisciplinar",
        historico_desenvolvimento="Apresenta atraso na aquisição da fala...",
        exame_estado_mental="Contato visual preservado, boa interação lúdica.",
        hipotese_diagnostica="Transtorno dos sons da fala.",
        conduta_recomendacoes="Recomenda-se terapia fonoaudiológica semanal.",
        cid_classificacao="CID-10",
        cid_codigo="F80.0",
        autorizacao_responsavel_id=resp.id,
        autorizacao_responsavel_nome=resp.nome_completo,
        autorizacao_data=date(2026, 11, 20),
        autorizacao_forma="Termo de consentimento assinado presencialmente",
        fotografia_emissao={"versao": 1, "snapshot": "dados gravados na emissao"}
    )
    memory_db.add(parecer_novo)
    memory_db.commit()

    novo_db = memory_db.query(ParecerConclusivo).filter(ParecerConclusivo.id == parecer_novo.id).first()
    assert novo_db is not None
    assert novo_db.estado == "Rascunho"
    assert novo_db.cid_codigo == "F80.0"
    assert novo_db.paciente.nome_completo == "Criança Teste"
    assert novo_db.usuario.nome == "Dra. Fonoaudióloga"
    assert novo_db.responsavel_autorizacao.nome_completo == "Mãe da Criança"


def test_parecer_schemas_validation():
    """1.2: Validação de texto vazio, CID sem autorização e serialização."""
    # Teste de texto composto apenas por espaços
    with pytest.raises(ValidationError) as exc:
        ParecerInput(finalidade="   ")
    assert "espaços em branco" in str(exc.value)

    with pytest.raises(ValidationError) as exc:
        ParecerInput(historico_desenvolvimento="   ")
    assert "espaços em branco" in str(exc.value)

    # Teste de CID sem classificação
    with pytest.raises(ValidationError) as exc:
        ParecerInput(cid_codigo="F80.0")
    assert "classificação do CID" in str(exc.value)

    # Teste de CID sem responsável
    with pytest.raises(ValidationError) as exc:
        ParecerInput(
            cid_classificacao="CID-10",
            cid_codigo="F80.0",
            autorizacao_data=date(2026, 11, 20),
            autorizacao_forma="Termo assinado"
        )
    assert "identificação do responsável" in str(exc.value)

    # Teste de CID sem data de autorização
    with pytest.raises(ValidationError) as exc:
        ParecerInput(
            cid_classificacao="CID-10",
            cid_codigo="F80.0",
            autorizacao_responsavel_nome="Maria Silva",
            autorizacao_forma="Termo assinado"
        )
    assert "data da autorização" in str(exc.value)

    # Teste de CID sem forma de autorização
    with pytest.raises(ValidationError) as exc:
        ParecerInput(
            cid_classificacao="CID-10",
            cid_codigo="F80.0",
            autorizacao_responsavel_nome="Maria Silva",
            autorizacao_data=date(2026, 11, 20)
        )
    assert "forma de autorização" in str(exc.value)

    # Teste de classificação sem código
    with pytest.raises(ValidationError) as exc:
        ParecerInput(cid_classificacao="CID-10")
    assert "sem o código" in str(exc.value)

    # Teste de CID válido com autorização completa
    valid_input = ParecerInput(
        finalidade="Relatório escolar",
        cid_classificacao="CID-10",
        cid_codigo="F80.0",
        autorizacao_responsavel_nome="Maria Silva",
        autorizacao_data=date(2026, 11, 20),
        autorizacao_forma="Termo assinado"
    )
    assert valid_input.cid_codigo == "F80.0"

    # Teste de emissão: validação de dados profissionais
    with pytest.raises(ValidationError):
        ParecerEmitirInput(
            nome_profissional="   ",
            registro_profissional="CRFa 2-12345"
        )

    with pytest.raises(ValidationError):
        ParecerEmitirInput(
            nome_profissional="Dra. Fonoaudióloga",
            registro_profissional="   "
        )


def test_serialization_rascunho_e_legado():
    """1.2: Serialização Pydantic de rascunho novo e de registro legado."""
    p_id = uuid.uuid4()
    paciente_id = uuid.uuid4()

    # Rascunho
    rascunho_dict = {
        "id": p_id,
        "paciente_id": paciente_id,
        "estado": "Rascunho",
        "finalidade": "Relatório para neuropediatra",
        "escola": "Escola Estadual",
        "serie": "2º Ano",
        "historico_desenvolvimento": "Histórico do desenvolvimento...",
        "exame_estado_mental": "Exame do estado mental...",
        "hipotese_diagnostica": "Hipótese clínica descritiva sem CID",
        "conduta_recomendacoes": "Orientações...",
        "cid_classificacao": None,
        "cid_codigo": None,
        "autorizacao_responsavel_id": None,
        "autorizacao_responsavel_nome": None,
        "autorizacao_data": None,
        "autorizacao_forma": None,
        "fotografia_emissao": None,
        "corpo_texto": None,
        "data_emissao": None,
        "data_criacao": datetime.utcnow(),
        "data_atualizacao": datetime.utcnow()
    }
    rascunho_resp = ParecerDetailResponse.model_validate(rascunho_dict)
    assert rascunho_resp.estado == "Rascunho"
    assert rascunho_resp.data_emissao is None
    assert rascunho_resp.corpo_texto is None
    assert rascunho_resp.finalidade == "Relatório para neuropediatra"

    # Legado
    legado_dict = {
        "id": p_id,
        "paciente_id": paciente_id,
        "estado": "Emitido",
        "finalidade": None,
        "escola": None,
        "serie": None,
        "historico_desenvolvimento": None,
        "exame_estado_mental": None,
        "hipotese_diagnostica": None,
        "conduta_recomendacoes": None,
        "cid_classificacao": None,
        "cid_codigo": None,
        "autorizacao_responsavel_id": None,
        "autorizacao_responsavel_nome": None,
        "autorizacao_data": None,
        "autorizacao_forma": None,
        "fotografia_emissao": None,
        "corpo_texto": "Corpo de texto legado registrado antes da migração.",
        "data_emissao": datetime(2025, 8, 14, 10, 0, 0),
        "data_criacao": datetime(2025, 8, 14, 10, 0, 0),
        "data_atualizacao": None
    }
    legado_resp = ParecerDetailResponse.model_validate(legado_dict)
    assert legado_resp.estado == "Emitido"
    assert legado_resp.corpo_texto == "Corpo de texto legado registrado antes da migração."
    assert legado_resp.data_emissao == datetime(2025, 8, 14, 10, 0, 0)
