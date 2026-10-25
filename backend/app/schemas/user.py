import uuid
from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, EmailStr, ConfigDict, Field

PerfilUsuario = Literal["Secretária", "Doutora", "Administração"]


class UserBase(BaseModel):
    nome: str = Field(..., min_length=2, max_length=255, description="Nome completo do usuário")
    email: EmailStr
    role: PerfilUsuario = Field(..., description="Perfil de acesso obrigatório (Secretária, Doutora, Administração)")
    status: bool = True


class UserCreate(BaseModel):
    nome: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    senha: str = Field(..., min_length=6, max_length=100, description="Senha inicial")
    role: PerfilUsuario = Field(..., description="Seleção obrigatória do perfil")


class UserUpdate(BaseModel):
    nome: Optional[str] = Field(None, min_length=2, max_length=255)
    email: Optional[EmailStr] = None
    role: Optional[PerfilUsuario] = None
    status: Optional[bool] = None


class UserStatusUpdate(BaseModel):
    status: bool = Field(..., description="Novo status do usuário (True=Ativo, False=Inativo)")


class PasswordReset(BaseModel):
    nova_senha: str = Field(..., min_length=6, max_length=100, description="Nova senha definida pelo administrador")


class UserResponse(BaseModel):
    id: uuid.UUID
    nome: str
    email: str
    role: str
    status: bool
    data_criacao: datetime

    model_config = ConfigDict(from_attributes=True)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UserResponse
