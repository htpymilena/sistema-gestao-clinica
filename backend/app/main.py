from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import (
    get_swagger_ui_html,
    get_swagger_ui_oauth2_redirect_html,
)
from fastapi.openapi.utils import get_openapi
from fastapi.responses import HTMLResponse
from app.core.config import settings
from app.api.v1.router import api_router


SWAGGER_CUSTOM_CSS = """
<style>
  .swagger-ui .servers-title,
  .swagger-ui .servers {
    display: none !important;
  }
</style>
"""


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Executado na inicialização
    try:
        from app.core.database import SessionLocal
        from app.core.init_db import init_db
        db = SessionLocal()
        try:
            init_db(db)
        finally:
            db.close()
    except Exception as e:
        print(f"[AVISO] Não foi possível executar inicialização do banco/seed: {e}")
    yield
    # Executado no encerramento


app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=None,
    redoc_url=f"{settings.API_V1_STR}/redoc",
    lifespan=lifespan
)

# CORS Middleware
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

# Rotas da API v1
app.include_router(api_router, prefix=settings.API_V1_STR)


def custom_openapi():
    """Remove o prefixo /api/v1 apenas da exibição das rotas no OpenAPI,
    mantendo servers configurado internamente para o Try it out."""
    if app.openapi_schema:
        return app.openapi_schema

    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        openapi_version=app.openapi_version,
        summary=app.summary,
        description=app.description,
        routes=app.routes,
    )

    prefix = settings.API_V1_STR.rstrip("/")
    stripped_paths = {}
    for path, path_item in openapi_schema.get("paths", {}).items():
        if path == prefix:
            display_path = "/"
        elif path.startswith(f"{prefix}/"):
            display_path = path[len(prefix):]
        else:
            display_path = path
        stripped_paths[display_path] = path_item

    openapi_schema["paths"] = stripped_paths
    openapi_schema["servers"] = [{"url": settings.API_V1_STR}]
    app.openapi_schema = openapi_schema
    return app.openapi_schema


app.openapi = custom_openapi


@app.get(f"{settings.API_V1_STR}/docs", include_in_schema=False)
async def custom_swagger_ui_html(req: Request) -> HTMLResponse:
    """Serve o Swagger UI com CSS personalizado para ocultar a seção Servers."""
    root_path = req.scope.get("root_path", "").rstrip("/")
    openapi_url = f"{root_path}{app.openapi_url}"
    oauth2_redirect_url = app.swagger_ui_oauth2_redirect_url
    if oauth2_redirect_url:
        oauth2_redirect_url = f"{root_path}{oauth2_redirect_url}"

    response = get_swagger_ui_html(
        openapi_url=openapi_url,
        title=f"{app.title} - Swagger UI",
        oauth2_redirect_url=oauth2_redirect_url,
        init_oauth=app.swagger_ui_init_oauth,
        swagger_ui_parameters=app.swagger_ui_parameters,
    )
    html = response.body.decode("utf-8").replace("</head>", f"{SWAGGER_CUSTOM_CSS}</head>", 1)
    return HTMLResponse(content=html, status_code=response.status_code)


if app.swagger_ui_oauth2_redirect_url:
    @app.get(app.swagger_ui_oauth2_redirect_url, include_in_schema=False)
    async def swagger_ui_redirect() -> HTMLResponse:
        return get_swagger_ui_oauth2_redirect_html()
