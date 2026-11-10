import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator


class BloqueioBase(BaseModel):
    usuario_id: uuid.UUID = Field(..., description="Identificador da Doutora cujo horário será bloqueado")
    data_hora_inicio: datetime = Field(..., description="Data e hora de início do bloqueio")
    data_hora_fim: datetime = Field(..., description="Data e hora de término do bloqueio")
    motivo: Optional[str] = Field(None, max_length=255, description="Motivo ou descrição do bloqueio (ex: Almoço, Reunião)")

    @model_validator(mode="after")
    def validate_interval(self):
        if self.data_hora_fim <= self.data_hora_inicio:
            raise ValueError("A data/hora de término do bloqueio deve ser posterior à data/hora de início.")
        return self


class BloqueioCreate(BloqueioBase):
    pass


class BloqueioResponse(BaseModel):
    id: uuid.UUID
    usuario_id: uuid.UUID
    doutora_nome: Optional[str] = None
    criado_por_id: Optional[uuid.UUID] = None
    criador_nome: Optional[str] = None
    data_hora_inicio: datetime
    data_hora_fim: datetime
    motivo: Optional[str] = None
    status: bool
    data_criacao: datetime

    model_config = ConfigDict(from_attributes=True)
