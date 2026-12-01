import uuid
from typing import List, Optional
from datetime import date, datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.core.validators import clean_cpf, validate_cpf, format_cpf, validate_cns, format_cns


# ---------------------------------------------------------
# Schemas de Endereço
# ---------------------------------------------------------
class EnderecoBase(BaseModel):
    titulo_local: Optional[str] = Field("Residência", description="Identificação do local, ex: Residência, Casa da Avó")
    cep: str = Field(..., description="CEP no formato 00000-000 ou 8 dígitos")
    logradouro: str = Field(..., min_length=2, max_length=255)
    numero: str = Field(..., min_length=1, max_length=50)
    bairro: str = Field(..., min_length=1, max_length=100)
    cidade: str = Field(..., min_length=1, max_length=100)
    estado: str = Field(..., min_length=2, max_length=50)


class EnderecoCreate(EnderecoBase):
    pass


class EnderecoUpdate(BaseModel):
    id: Optional[uuid.UUID] = None
    titulo_local: Optional[str] = None
    cep: Optional[str] = None
    logradouro: Optional[str] = None
    numero: Optional[str] = None
    bairro: Optional[str] = None
    cidade: Optional[str] = None
    estado: Optional[str] = None


class EnderecoResponse(EnderecoBase):
    id: uuid.UUID
    paciente_id: uuid.UUID
    status: bool

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------
# Schemas de Responsável Legal
# ---------------------------------------------------------
class ResponsavelBase(BaseModel):
    nome_completo: str = Field(..., min_length=3, max_length=255)
    cpf: str = Field(..., description="CPF válido do responsável legal")
    contato: str = Field(..., min_length=8, max_length=50, description="Telefone ou celular com DDD")
    parentesco: str = Field(..., min_length=2, max_length=50, description="Parentesco, ex: Mãe, Pai, Avó, Tutor")

    @field_validator("cpf")
    @classmethod
    def validate_cpf_field(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("O CPF do responsável é obrigatório.")
        cleaned = clean_cpf(v)
        if not cleaned:
            raise ValueError("O CPF do responsável é obrigatório.")
        if len(cleaned) == 11:
            return format_cpf(cleaned)
        if len(cleaned) < 11:
            padded = cleaned.zfill(11)
            return format_cpf(padded)
        return format_cpf(cleaned[:11])


class ResponsavelCreate(ResponsavelBase):
    pass


class ResponsavelUpdate(BaseModel):
    id: Optional[uuid.UUID] = None
    nome_completo: Optional[str] = None
    cpf: Optional[str] = None
    contato: Optional[str] = None
    parentesco: Optional[str] = None

    @field_validator("cpf")
    @classmethod
    def validate_cpf_field(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = clean_cpf(v)
        if not cleaned:
            return None
        if len(cleaned) == 11:
            return format_cpf(cleaned)
        if len(cleaned) < 11:
            padded = cleaned.zfill(11)
            return format_cpf(padded)
        return format_cpf(cleaned[:11])


class ResponsavelResponse(ResponsavelBase):
    id: uuid.UUID
    paciente_id: uuid.UUID
    status: bool

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------
# Schemas de Paciente
# ---------------------------------------------------------
def _validate_optional_patient_cpf(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    if not validate_cpf(s):
        raise ValueError("CPF do paciente inválido.")
    return format_cpf(s)


def _validate_optional_patient_cns(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    if not validate_cns(s):
        raise ValueError("CNS do paciente inválido. Deve conter 15 dígitos válidos.")
    return format_cns(s)


class PacienteBase(BaseModel):
    nome_completo: str = Field(..., min_length=3, max_length=255)
    data_nascimento: date
    sexo: str = Field(..., description="Masculino, Feminino ou Outro")
    cpf: Optional[str] = Field(None, description="CPF opcional do paciente")
    cns: Optional[str] = Field(None, description="Cartão Nacional de Saúde (CNS) opcional do paciente")

    @field_validator("cpf", mode="before")
    @classmethod
    def check_cpf(cls, v: Optional[str]) -> Optional[str]:
        return _validate_optional_patient_cpf(v)

    @field_validator("cns", mode="before")
    @classmethod
    def check_cns(cls, v: Optional[str]) -> Optional[str]:
        return _validate_optional_patient_cns(v)


class PacienteCreate(PacienteBase):
    endereco: Optional[EnderecoCreate] = None
    enderecos: Optional[List[EnderecoCreate]] = None
    responsaveis: List[ResponsavelCreate] = Field(..., min_length=1, description="Ao menos um responsável legal é obrigatório")

    @field_validator("enderecos", mode="before")
    @classmethod
    def consolidate_enderecos(cls, v, info):
        # Permite passar endereco ou enderecos
        return v

    def get_enderecos_list(self) -> List[EnderecoCreate]:
        if self.enderecos:
            return self.enderecos
        if self.endereco:
            return [self.endereco]
        raise ValueError("É obrigatório informar ao menos um endereço.")


class PacienteUpdate(BaseModel):
    nome_completo: Optional[str] = None
    data_nascimento: Optional[date] = None
    sexo: Optional[str] = None
    cpf: Optional[str] = None
    cns: Optional[str] = None
    enderecos: Optional[List[EnderecoUpdate]] = None
    responsaveis: Optional[List[ResponsavelUpdate]] = None

    @field_validator("cpf", mode="before")
    @classmethod
    def check_cpf(cls, v: Optional[str]) -> Optional[str]:
        return _validate_optional_patient_cpf(v)

    @field_validator("cns", mode="before")
    @classmethod
    def check_cns(cls, v: Optional[str]) -> Optional[str]:
        return _validate_optional_patient_cns(v)


class PacienteListItemResponse(BaseModel):
    id: uuid.UUID
    nome_completo: str
    data_nascimento: date
    sexo: str
    cpf: Optional[str] = None
    cns: Optional[str] = None
    status: bool
    data_cadastro: datetime
    responsavel_principal: Optional[str] = None
    contato_principal: Optional[str] = None
    proxima_sessao: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class PacienteDetailResponse(BaseModel):
    id: uuid.UUID
    nome_completo: str
    data_nascimento: date
    sexo: str
    cpf: Optional[str] = None
    cns: Optional[str] = None
    status: bool
    data_cadastro: datetime
    enderecos: List[EnderecoResponse] = []
    responsaveis: List[ResponsavelResponse] = []
    proxima_sessao: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
