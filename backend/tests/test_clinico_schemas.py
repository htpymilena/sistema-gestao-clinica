import uuid
from datetime import datetime, date
import pytest
from pydantic import ValidationError
from app.schemas.clinico import (
    AnotacaoSessaoCreate,
    AnotacaoSessaoResponse,
    AnamneseInput,
    AnamneseResponse,
    SessaoProntuarioResponse,
    ProntuarioPacienteResponse
)


def test_anotacao_sessao_create_valid():
    anot_aval = AnotacaoSessaoCreate(tipo="Avaliativa", texto_livre="Evolução de teste avaliativa.")
    assert anot_aval.tipo == "Avaliativa"
    assert anot_aval.texto_livre == "Evolução de teste avaliativa."

    anot_inter = AnotacaoSessaoCreate(tipo="Interventiva", texto_livre="  Evolução de teste com espaços ao redor.  ")
    assert anot_inter.tipo == "Interventiva"
    assert anot_inter.texto_livre == "Evolução de teste com espaços ao redor."


def test_anotacao_sessao_create_invalid_tipo():
    with pytest.raises(ValidationError):
        AnotacaoSessaoCreate(tipo="Invalido", texto_livre="Texto da anotação.")


def test_anotacao_sessao_create_rejects_empty_texto():
    with pytest.raises(ValidationError):
        AnotacaoSessaoCreate(tipo="Avaliativa", texto_livre="")

    with pytest.raises(ValidationError):
        AnotacaoSessaoCreate(tipo="Avaliativa", texto_livre="   \n\t   ")


def test_anotacao_sessao_response_legacy_serialization():
    # Anotações legadas sem tipo devem serializar com tipo=None sem estourar erro
    legacy = AnotacaoSessaoResponse(
        id=uuid.uuid4(),
        sessao_id=uuid.uuid4(),
        tipo=None,
        texto_livre="Anotação clínica antiga sem tipo informado.",
        data_registro=datetime.utcnow()
    )
    assert legacy.tipo is None
    assert "antiga" in legacy.texto_livre


def test_anamnese_input_and_response():
    data = AnamneseInput(
        escolaridade="Ensino Fundamental I",
        tipo_parto="Cesariana",
        intercorrencias="Nenhuma intercorrência no parto.",
        seletividade_alimentar="Recusa texturas pastosas.",
        dificuldade_rotina="Resiste a transições de atividade.",
        sensibilidade_etiquetas="Incomoda-se com etiquetas de roupas.",
        historico_familiar="Tio paterno com atraso de fala.",
        adesao_regras="Boa compreensão com suporte visual.",
        observacao="Observações complementares importantes."
    )
    assert data.tipo_parto == "Cesariana"
    assert data.observacao == "Observações complementares importantes."

    resp = AnamneseResponse(
        id=uuid.uuid4(),
        paciente_id=uuid.uuid4(),
        data_registro=datetime.utcnow(),
        data_ultima_atualizacao=datetime.utcnow(),
        **data.model_dump()
    )
    assert resp.escolaridade == "Ensino Fundamental I"


def test_prontuario_paciente_response():
    paciente_id = uuid.uuid4()
    sessao_id = uuid.uuid4()

    sessao = SessaoProntuarioResponse(
        id=sessao_id,
        paciente_id=paciente_id,
        usuario_id=uuid.uuid4(),
        doutora_nome="Dra. Fonoaudióloga",
        data_hora_inicio=datetime(2026, 11, 24, 14, 0),
        data_hora_fim=datetime(2026, 11, 24, 15, 0),
        status="Realizada",
        evolucao=AnotacaoSessaoResponse(
            id=uuid.uuid4(),
            sessao_id=sessao_id,
            tipo="Interventiva",
            texto_livre="Excelente engajamento nas atividades lúdicas.",
            data_registro=datetime.utcnow()
        )
    )

    prontuario = ProntuarioPacienteResponse(
        paciente_id=paciente_id,
        nome="Criança Teste",
        data_nascimento=date(2019, 3, 15),
        sexo="Masculino",
        status=True,
        anamnese=None,
        sessoes=[sessao]
    )
    assert prontuario.nome == "Criança Teste"
    assert len(prontuario.sessoes) == 1
    assert prontuario.sessoes[0].evolucao.tipo == "Interventiva"
