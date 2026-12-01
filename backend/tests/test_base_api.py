from fastapi.testclient import TestClient
from app.core.config import settings
from app.main import app

client = TestClient(app)


def test_initial_routes_removed():
    assert client.get("/").status_code == 404
    assert client.get("/health").status_code == 404
    assert client.get(f"{settings.API_V1_STR}/health").status_code == 404


def test_openapi_hides_prefix_in_paths_and_keeps_servers():
    response = client.get(f"{settings.API_V1_STR}/openapi.json")
    assert response.status_code == 200
    schema = response.json()

    assert schema["servers"] == [{"url": settings.API_V1_STR}]

    paths = schema["paths"]
    assert len(paths) > 0
    assert all(not path.startswith(settings.API_V1_STR) for path in paths)
    assert "/auth/login" in paths
    assert "/pacientes" in paths
    assert "/agenda" in paths

    # Preserva tags, métodos, descrições e esquema de autenticação (Authorize)
    login_post = paths["/auth/login"]["post"]
    assert "Autenticação" in login_post["tags"]
    assert "summary" in login_post or "description" in login_post

    security_schemes = schema["components"]["securitySchemes"]
    assert "HTTPBearer" in security_schemes
    assert paths["/auth/me"]["get"]["security"] == [{"HTTPBearer": []}]


def test_swagger_ui_custom_css_hides_servers_and_keeps_authorize():
    response = client.get(f"{settings.API_V1_STR}/docs")
    assert response.status_code == 200
    html = response.text

    assert f"url: '{settings.API_V1_STR}/openapi.json'" in html
    assert ".swagger-ui .servers-title" in html
    assert ".swagger-ui .servers" in html
    assert "display: none !important;" in html
    assert ".scheme-container" not in html
    assert ".auth-wrapper" not in html


def test_real_backend_routes_preserve_api_v1_prefix():
    # Sem /api/v1 a rota real não existe
    assert client.post("/auth/login", json={}).status_code == 404
    # Com /api/v1 a rota real responde normalmente (422 por payload vazio)
    assert client.post(f"{settings.API_V1_STR}/auth/login", json={}).status_code == 422
