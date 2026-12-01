import uuid
from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, EmailStr, ConfigDict, Field, field_validator
from app.core.validators import validate_cns, format_cns, validate_cbo, format_cbo

PerfilUsuario = Literal["Secretária", "Doutora", "Administração"]


def _validate_optional_cns(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    if not validate_cns(s):
        raise ValueError("CNS inválido. Deve conter 15 dígitos válidos segundo o padrão do Ministério da Saúde.")
    return format_cns(s)


def _validate_optional_cbo(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    if not validate_cbo(s):
        raise ValueError("CBO inválido. Deve conter 6 dígitos numéricos (ex: 223810).")
    return format_cbo(s)


class UserBase(BaseModel):
    nome: str = Field(..., min_length=2, max_length=255, description="Nome completo do usuário")
    email: EmailStr
    role: PerfilUsuario = Field(..., description="Perfil de acesso obrigatório (Secretária, Doutora, Administração)")
    status: bool = True
    cns: Optional[str] = Field(None, description="Cartão Nacional de Saúde (CNS) opcional do profissional")
    cbo: Optional[str] = Field(None, description="Código CBO opcional do profissional (6 dígitos)")


class UserCreate(BaseModel):
    nome: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    senha: str = Field(..., min_length=6, max_length=100, description="Senha inicial")
    role: PerfilUsuario = Field(..., description="Seleção obrigatória do perfil")
    cns: Optional[str] = Field(None, description="CNS opcional (15 dígitos)")
    cbo: Optional[str] = Field(None, description="CBO opcional (6 dígitos)")

    @field_validator("cns", mode="before")
    @classmethod
    def check_cns(cls, v: Optional[str]) -> Optional[str]:
        return _validate_optional_cns(v)

    @field_validator("cbo", mode="before")
    @classmethod
    def check_cbo(cls, v: Optional[str]) -> Optional[str]:
        return _validate_optional_cbo(v)


class UserUpdate(BaseModel):
    nome: Optional[str] = Field(None, min_length=2, max_length=255)
    email: Optional[EmailStr] = None
    role: Optional[PerfilUsuario] = None
    status: Optional[bool] = None
    cns: Optional[str] = Field(None, description="CNS opcional (15 dígitos)")
    cbo: Optional[str] = Field(None, description="CBO opcional (6 dígitos)")

    @field_validator("cns", mode="before")
    @classmethod
    def check_cns(cls, v: Optional[str]) -> Optional[str]:
        return _validate_optional_cns(v)

    @field_validator("cbo", mode="before")
    @classmethod
    def check_cbo(cls, v: Optional[str]) -> Optional[str]:
        return _validate_optional_cbo(v)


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
    cns: Optional[str] = None
    cbo: Optional[str] = None
    data_criacao: datetime

    model_config = ConfigDict(from_attributes=True)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UserResponse
