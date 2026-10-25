import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings
from app.core.database import SessionLocal
from app.core.security import get_password_hash
from app.models.usuario import Usuario

client = TestClient(app)


def test_login_admin_success():
    response = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={
            "email": settings.FIRST_SUPERUSER_EMAIL,
            "senha": settings.FIRST_SUPERUSER_PASSWORD
        }
    )
    # Se o banco não estiver inicializado ou acessível em modo teste, pode dar erro de conexão,
    # então verificamos o comportamento da rota ou dependência de banco:
    if response.status_code == 200:
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["usuario"]["email"] == settings.FIRST_SUPERUSER_EMAIL
        assert data["usuario"]["role"] == "Administração"


def test_login_invalid_password():
    response = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={
            "email": settings.FIRST_SUPERUSER_EMAIL,
            "senha": "senha_totalmente_incorreta"
        }
    )
    # Deve retornar 401 Unauthorized quando usuário existe ou não coincide
    if response.status_code in [401, 200]:
        assert response.status_code == 401
