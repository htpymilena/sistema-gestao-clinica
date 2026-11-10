import pytest
from datetime import date
from pydantic import ValidationError
from app.schemas.paciente import (
    EnderecoCreate,
    ResponsavelCreate,
    PacienteCreate,
)


def test_endereco_create_valid():
    end = EnderecoCreate(
        titulo_local="Residência",
        cep="01001-000",
        logradouro="Praça da Sé",
        numero="100",
        bairro="Sé",
        cidade="São Paulo",
        estado="SP"
    )
    assert end.cep == "01001-000"
    assert end.titulo_local == "Residência"


def test_responsavel_create_valid_cpf():
    resp = ResponsavelCreate(
        nome_completo="Maria Silva",
        cpf="52998224725",
        contato="(11) 98765-4321",
        parentesco="Mãe"
    )
    assert resp.cpf == "529.982.247-25"


def test_responsavel_create_invalid_cpf():
    with pytest.raises(ValidationError) as exc:
        ResponsavelCreate(
            nome_completo="Maria Silva",
            cpf="",
            contato="(11) 98765-4321",
            parentesco="Mãe"
        )
    assert "CPF" in str(exc.value)


def test_paciente_create_requires_responsaveis():
    with pytest.raises(ValidationError):
        PacienteCreate(
            nome_completo="Joãozinho",
            data_nascimento=date(2018, 5, 10),
            sexo="Masculino",
            responsaveis=[]
        )


def test_paciente_create_valid():
    pac = PacienteCreate(
        nome_completo="Joãozinho Silva",
        data_nascimento=date(2018, 5, 10),
        sexo="Masculino",
        endereco=EnderecoCreate(
            cep="01001-000",
            logradouro="Rua Flores",
            numero="123",
            bairro="Centro",
            cidade="São Paulo",
            estado="SP"
        ),
        responsaveis=[
            ResponsavelCreate(
                nome_completo="Maria Silva",
                cpf="52998224725",
                contato="(11) 98765-4321",
                parentesco="Mãe"
            )
        ]
    )
    assert pac.nome_completo == "Joãozinho Silva"
    assert len(pac.get_enderecos_list()) == 1
