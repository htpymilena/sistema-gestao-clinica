import uuid
from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator

StatusSessao = Literal["Agendada", "Realizada", "Falta", "Cancelada"]


class SessaoBase(BaseModel):
    paciente_id: uuid.UUID
    usuario_id: uuid.UUID
    data_hora_inicio: datetime
    data_hora_fim: datetime
    tipo_sessao: Optional[str] = Field("Interventiva", description="Tipo da sessão: Avaliativa ou Interventiva")

    @model_validator(mode="after")
    def validate_interval(self):
        if self.data_hora_fim <= self.data_hora_inicio:
            raise ValueError("A data/hora de término deve ser posterior à data/hora de início.")
        return self


class SessaoCreate(SessaoBase):
    pass


class SessaoStatusUpdate(BaseModel):
    status: StatusSessao = Field(..., description="Novo status da sessão (Agendada, Realizada, Falta, Cancelada)")


class SessaoReschedule(BaseModel):
    data_hora_inicio: datetime
    data_hora_fim: datetime
    status: Optional[StatusSessao] = "Agendada"

    @model_validator(mode="after")
    def validate_interval(self):
        if self.data_hora_fim <= self.data_hora_inicio:
            raise ValueError("A data/hora de término deve ser posterior à data/hora de início.")
        return self


class SessaoOperacionalResponse(BaseModel):
    """Payload operacional retornado para Secretária e exibição geral da agenda."""
    id: uuid.UUID
    paciente_id: uuid.UUID
    paciente_nome: Optional[str] = None
    usuario_id: uuid.UUID
    doutora_nome: Optional[str] = None
    data_hora_inicio: datetime
    data_hora_fim: datetime
    status: str
    data_criacao: datetime
    tipo_sessao: Optional[str] = "Interventiva"

    model_config = ConfigDict(from_attributes=True)


class SessaoClinicaResponse(SessaoOperacionalResponse):
    """Payload clínico adicional retornado exclusivamente para a Doutora."""
    tem_anotacao: bool = False
    anotacao_id: Optional[uuid.UUID] = None
