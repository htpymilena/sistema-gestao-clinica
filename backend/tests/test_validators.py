import pytest
from pydantic import ValidationError
from app.core.config import Settings
from app.core.validators import (
    clean_cpf,
    validate_cpf,
    format_cpf,
    validate_cns,
    format_cns,
    validate_cnes,
    format_cnes,
    validate_cbo,
    format_cbo,
)


def test_clean_cpf():
    assert clean_cpf("123.456.789-00") == "12345678900"
    assert clean_cpf(" 12345678900 ") == "12345678900"
    assert clean_cpf(None) == ""
    assert clean_cpf("") == ""


def test_validate_cpf_valid():
    # CPFs gerados e válidos de teste
    assert validate_cpf("52998224725") is True
    assert validate_cpf("529.982.247-25") is True
    assert validate_cpf("01234567890") is True  # 012345678-90 é matematicamente válido


def test_validate_cpf_invalid_digits():
    # CPFs com dígitos incorretos
    assert validate_cpf("52998224726") is False
    assert validate_cpf("12345678900") is False
    assert validate_cpf("11122233344") is False


def test_validate_cpf_invalid_repeated():
    assert validate_cpf("00000000000") is False
    assert validate_cpf("11111111111") is False
    assert validate_cpf("99999999999") is False


def test_validate_cpf_invalid_length():
    assert validate_cpf("123") is False
    assert validate_cpf("123456789012") is False
    assert validate_cpf("") is False


def test_format_cpf():
    assert format_cpf("52998224725") == "529.982.247-25"
    assert format_cpf("123") == "123"


def _gerar_cns_provisorio_sintetico(base14: str) -> str:
    """Gera CNS provisório sintético (iniciado em 7, 8 ou 9) matematicamente válido."""
    for dv in range(10):
        candidato = f"{base14}{dv}"
        soma = sum(int(candidato[i]) * (15 - i) for i in range(15))
        if soma % 11 == 0:
            return candidato
    raise AssertionError("Não foi possível gerar CNS sintético")


def _gerar_cns_definitivo_sintetico(pis11: str) -> str:
    """Gera CNS definitivo sintético (iniciado em 1 ou 2) matematicamente válido."""
    soma = sum(int(pis11[i]) * (15 - i) for i in range(11))
    dv = 11 - (soma % 11)
    if dv == 11:
        dv = 0
    if dv == 10:
        dv = 11 - ((soma + 2) % 11)
        return f"{pis11}001{dv}"
    return f"{pis11}000{dv}"


def test_validate_and_format_cns():
    cns_def = _gerar_cns_definitivo_sintetico("12345678901")
    cns_prov = _gerar_cns_provisorio_sintetico("80000000000002")

    assert validate_cns(cns_def) is True
    assert validate_cns(format_cns(cns_def)) is True
    assert validate_cns(cns_prov) is True

    assert validate_cns("000000000000000") is False
    assert validate_cns("300000000000000") is False
    assert validate_cns("123456789010009") is False
    assert validate_cns("12345") is False


def test_validate_cnes_and_cbo():
    assert validate_cnes("1234567") is True
    assert format_cnes("123-4567") == "1234567"
    assert validate_cnes("0000000") is False
    assert validate_cnes("12345") is False

    assert validate_cbo("223810") is True
    assert validate_cbo("2238-10") is True
    assert format_cbo("2238-10") == "223810"
    assert validate_cbo("000000") is False
    assert validate_cbo("2238") is False


def test_settings_clinica_cnes_validation():
    s_empty = Settings(CLINICA_CNES="   ")
    assert s_empty.CLINICA_CNES is None

    s_valid = Settings(CLINICA_CNES="2077485")
    assert s_valid.CLINICA_CNES == "2077485"

    with pytest.raises(ValidationError):
        Settings(CLINICA_CNES="123")
