from fastapi import APIRouter

api_router = APIRouter()


@api_router.get("/health", tags=["Health"])
def ping():
    return {
        "status": "ok",
        "message": "API REST do Sistema Clínico operacional"
    }
