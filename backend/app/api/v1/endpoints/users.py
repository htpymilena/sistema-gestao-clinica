import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.core.database import get_db
from app.core.security import get_password_hash
from app.models.usuario import Usuario
from app.schemas.user import (
    UserCreate,
    UserUpdate,
    UserStatusUpdate,
    PasswordReset,
    UserResponse
)
from app.api.deps import require_role

router = APIRouter(dependencies=[Depends(require_role(["Administração"]))])


@router.get("", response_model=List[UserResponse], summary="Lista todos os usuários")
def list_users(
    search: Optional[str] = Query(None, description="Busca por nome ou e-mail"),
    status_filter: Optional[bool] = Query(None, alias="status", description="Filtrar por status ativo/inativo"),
    db: Session = Depends(get_db)
):
    """
    Retorna a lista de contas cadastradas. Acesso exclusivo para o perfil Administração.
    """
    query = db.query(Usuario)
    if search:
        search_fmt = f"%{search.strip()}%"
        query = query.filter(or_(Usuario.nome.ilike(search_fmt), Usuario.email.ilike(search_fmt)))
    if status_filter is not None:
        query = query.filter(Usuario.status == status_filter)

    users = query.order_by(Usuario.data_criacao.desc()).all()
    return users


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED, summary="Cadastra um novo usuário")
def create_user(
    user_in: UserCreate,
    db: Session = Depends(get_db)
):
    """
    Cadastra uma nova conta de funcionário. A seleção do perfil é obrigatória.
    Acesso exclusivo para o perfil Administração.
    """
    existing = db.query(Usuario).filter(Usuario.email == user_in.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe uma conta de usuário cadastrada com este e-mail."
        )

    novo_usuario = Usuario(
        nome=user_in.nome,
        email=user_in.email,
        senha=get_password_hash(user_in.senha),
        role=user_in.role,
        cns=user_in.cns,
        cbo=user_in.cbo,
        status=True
    )
    db.add(novo_usuario)
    db.commit()
    db.refresh(novo_usuario)
    return novo_usuario


@router.get("/{user_id}", response_model=UserResponse, summary="Obtém detalhes de um usuário")
def get_user_by_id(
    user_id: uuid.UUID,
    db: Session = Depends(get_db)
):
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não localizado."
        )
    return user


@router.put("/{user_id}", response_model=UserResponse, summary="Atualiza dados cadastrais de um usuário")
def update_user(
    user_id: uuid.UUID,
    user_in: UserUpdate,
    db: Session = Depends(get_db)
):
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não localizado."
        )

    if user_in.email and user_in.email != user.email:
        email_collision = db.query(Usuario).filter(Usuario.email == user_in.email).first()
        if email_collision:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Outro usuário já está utilizando este endereço de e-mail."
            )
        user.email = user_in.email

    if user_in.nome is not None:
        user.nome = user_in.nome
    if user_in.role is not None:
        user.role = user_in.role
    if user_in.status is not None:
        user.status = user_in.status
    if "cns" in user_in.model_fields_set:
        user.cns = user_in.cns
    if "cbo" in user_in.model_fields_set:
        user.cbo = user_in.cbo

    db.commit()
    db.refresh(user)
    return user


@router.patch("/{user_id}/status", response_model=UserResponse, summary="Altera a situação ativo/inativo (soft-delete)")
def toggle_user_status(
    user_id: uuid.UUID,
    status_in: UserStatusUpdate,
    db: Session = Depends(get_db)
):
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não localizado."
        )

    user.status = status_in.status
    db.commit()
    db.refresh(user)
    return user


@router.post("/{user_id}/reset-password", summary="Redefine a senha de um usuário")
def reset_user_password(
    user_id: uuid.UUID,
    reset_in: PasswordReset,
    db: Session = Depends(get_db)
):
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não localizado."
        )

    user.senha = get_password_hash(reset_in.nova_senha)
    db.commit()
    return {"message": "Senha do usuário redefinida com sucesso."}
