import pytest
from app.core.security import verify_password, get_password_hash, create_access_token, decode_access_token


def test_password_hashing():
    password = "SenhaSegura@2026"
    hashed = get_password_hash(password)
    assert hashed != password
    assert verify_password(password, hashed) is True
    assert verify_password("SenhaIncorreta", hashed) is False


def test_jwt_token_creation_and_decoding():
    user_id = "123e4567-e89b-12d3-a456-426614174000"
    role = "Administração"
    nome = "Admin Teste"

    token = create_access_token(subject=user_id, role=role, nome=nome)
    assert isinstance(token, str)

    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == user_id
    assert payload["role"] == role
    assert payload["nome"] == nome
    assert "exp" in payload


def test_invalid_jwt_token():
    invalid_token = "token.invalido.falso"
    payload = decode_access_token(invalid_token)
    assert payload is None
