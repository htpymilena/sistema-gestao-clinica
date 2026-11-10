from fastapi import APIRouter
from app.api.v1.endpoints import auth, users, agenda, sessoes, bloqueios, clinico, pacientes

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Autenticação"])
api_router.include_router(users.router, prefix="/users", tags=["Gestão de Usuários"])
api_router.include_router(agenda.router, prefix="/agenda", tags=["Agenda"])
api_router.include_router(sessoes.router, prefix="/sessoes", tags=["Sessões"])
api_router.include_router(bloqueios.router, prefix="/bloqueios", tags=["Bloqueios de Horário"])
api_router.include_router(pacientes.router, prefix="/pacientes", tags=["Pacientes"])
api_router.include_router(clinico.router, prefix="/clinico", tags=["Módulo Clínico (Restrito)"])


@api_router.get("/health", tags=["Health"])
def ping():
    return {
        "status": "ok",
        "message": "API REST do Sistema Clínico operacional"
    }
