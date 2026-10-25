from datetime import datetime
from sqlalchemy import Column, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class Anamnese(BaseEntity):
    __tablename__ = "anamneses"

    paciente_id = Column(
        UUID(as_uuid=True),
        ForeignKey("pacientes.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True
    )
    # 8 Critérios Clínicos em Texto Livre (RF07)
    escolaridade = Column(Text, nullable=True)
    tipo_parto = Column(Text, nullable=True)  # normal, cesariana, etc.
    intercorrencias = Column(Text, nullable=True)
    seletividade_alimentar = Column(Text, nullable=True)
    dificuldade_rotina = Column(Text, nullable=True)
    sensibilidade_etiquetas = Column(Text, nullable=True)
    historico_familiar = Column(Text, nullable=True)
    adesao_regras = Column(Text, nullable=True)

    # Campo adicional para texto livre solicitado pelo usuário
    observacao = Column(Text, nullable=True)

    data_registro = Column(DateTime, default=datetime.utcnow, nullable=False)
    data_ultima_atualizacao = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    paciente = relationship("Paciente", back_populates="anamnese")
