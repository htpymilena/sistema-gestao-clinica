from sqlalchemy import Column, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class Sessao(BaseEntity):
    __tablename__ = "sessoes"

    paciente_id = Column(
        UUID(as_uuid=True),
        ForeignKey("pacientes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    usuario_id = Column(
        UUID(as_uuid=True),
        ForeignKey("usuarios.id"),
        nullable=False,
        index=True
    )
    data_hora_inicio = Column(DateTime, nullable=False)
    data_hora_fim = Column(DateTime, nullable=False)
    status = Column(String(50), default="Agendada", nullable=False)  # Agendada, Realizada, Falta, Cancelada
    tipo_sessao = Column(String(50), default="Interventiva", nullable=True)  # Avaliativa ou Interventiva

    paciente = relationship("Paciente", back_populates="sessoes")
    usuario = relationship("Usuario", back_populates="sessoes")
    anotacao = relationship("AnotacaoSessao", back_populates="sessao", uselist=False, cascade="all, delete-orphan")
