from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import verify_password, create_access_token
from app.models.usuario import Usuario
from app.schemas.token import LoginRequest
from app.schemas.user import LoginResponse, UserResponse
from app.api.deps import get_current_user

router = APIRouter()


@router.post("/login", response_model=LoginResponse, summary="Efetua login do usuário")
def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db)
):
    """
    Autentica o funcionário através de e-mail e senha.
    Retorna o token JWT e as informações cadastrais do usuário autenticado.
    """
    user = db.query(Usuario).filter(Usuario.email == login_data.email).first()
    if not user or not verify_password(login_data.senha, user.senha):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha incorretos.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.status:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Esta conta de usuário está inativa. Acesso bloqueado pelo administrador.",
        )

    access_token = create_access_token(
        subject=user.id,
        role=user.role,
        nome=user.nome
    )

    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        usuario=UserResponse.model_validate(user)
    )


@router.get("/me", response_model=UserResponse, summary="Retorna os dados do usuário autenticado")
def get_current_user_profile(
    current_user: Usuario = Depends(get_current_user)
):
    """
    Retorna os dados cadastrais do funcionário autenticado via token de sessão.
    """
    return UserResponse.model_validate(current_user)
