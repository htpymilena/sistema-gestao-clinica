import pytest
from app.core.validators import clean_cpf, validate_cpf, format_cpf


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
