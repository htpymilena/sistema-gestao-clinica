import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings

client = TestClient(app)


def test_login_admin_success():
    response = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={
            "email": settings.FIRST_SUPERUSER_EMAIL,
            "senha": settings.FIRST_SUPERUSER_PASSWORD
        }
    )
    assert response.status_code == 200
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
            "senha": "senha_incorreta_totalmente"
        }
    )
    assert response.status_code == 401


def test_get_current_user_me():
    # Login primeiro para pegar o token
    login_res = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={
            "email": settings.FIRST_SUPERUSER_EMAIL,
            "senha": settings.FIRST_SUPERUSER_PASSWORD
        }
    )
    token = login_res.json()["access_token"]

    response = client.get(
        f"{settings.API_V1_STR}/auth/me",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    assert response.json()["email"] == settings.FIRST_SUPERUSER_EMAIL


def test_users_crud_and_rbac():
    # 1. Login como admin
    login_res = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={
            "email": settings.FIRST_SUPERUSER_EMAIL,
            "senha": settings.FIRST_SUPERUSER_PASSWORD
        }
    )
    admin_token = login_res.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    import uuid
    run_id = uuid.uuid4().hex[:6]
    # 2. Criar usuária Secretária
    sec_payload = {
        "nome": "Secretária Mariana",
        "email": f"mariana.{run_id}@clinica.com.br",
        "senha": "Secretaria@123",
        "role": "Secretária"
    }
    create_res = client.post(
        f"{settings.API_V1_STR}/users",
        json=sec_payload,
        headers=admin_headers
    )
    assert create_res.status_code == 201
    sec_user = create_res.json()
    assert sec_user["role"] == "Secretária"
    assert sec_user["status"] is True
    sec_id = sec_user["id"]

    # 3. Criar usuária Doutora
    doc_payload = {
        "nome": "Dra. Beatriz Santos",
        "email": f"beatriz.{run_id}@clinica.com.br",
        "senha": "Doutora@123",
        "role": "Doutora"
    }
    create_doc_res = client.post(
        f"{settings.API_V1_STR}/users",
        json=doc_payload,
        headers=admin_headers
    )
    assert create_doc_res.status_code == 201

    # 4. Verificar RBAC: Tentar listar usuários com a conta de Secretária
    sec_login_res = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={
            "email": sec_payload["email"],
            "senha": sec_payload["senha"]
        }
    )
    assert sec_login_res.status_code == 200
    sec_token = sec_login_res.json()["access_token"]

    forbidden_res = client.get(
        f"{settings.API_V1_STR}/users",
        headers={"Authorization": f"Bearer {sec_token}"}
    )
    assert forbidden_res.status_code == 403

    # 5. Inativar a secretária (Soft-delete)
    inactivate_res = client.patch(
        f"{settings.API_V1_STR}/users/{sec_id}/status",
        json={"status": False},
        headers=admin_headers
    )
    assert inactivate_res.status_code == 200
    assert inactivate_res.json()["status"] is False

    # 6. Tentar logar com a secretária inativada -> DEVE retornar 403
    blocked_login = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={
            "email": sec_payload["email"],
            "senha": sec_payload["senha"]
        }
    )
    assert blocked_login.status_code == 403

    # 7. Reativar e resetar senha
    reactivate_res = client.patch(
        f"{settings.API_V1_STR}/users/{sec_id}/status",
        json={"status": True},
        headers=admin_headers
    )
    assert reactivate_res.status_code == 200

    reset_res = client.post(
        f"{settings.API_V1_STR}/users/{sec_id}/reset-password",
        json={"nova_senha": "NovaSenhaSegura@2026"},
        headers=admin_headers
    )
    assert reset_res.status_code == 200

    # 8. Login com nova senha deve suceder
    new_login_res = client.post(
        f"{settings.API_V1_STR}/auth/login",
        json={
            "email": sec_payload["email"],
            "senha": "NovaSenhaSegura@2026"
        }
    )
    assert new_login_res.status_code == 200
