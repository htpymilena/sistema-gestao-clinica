from sqlalchemy import Column, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class BloqueioAgenda(BaseEntity):
    __tablename__ = "bloqueios_agenda"

    usuario_id = Column(
        UUID(as_uuid=True),
        ForeignKey("usuarios.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    criado_por_id = Column(
        UUID(as_uuid=True),
        ForeignKey("usuarios.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    data_hora_inicio = Column(DateTime, nullable=False, index=True)
    data_hora_fim = Column(DateTime, nullable=False, index=True)
    motivo = Column(String(255), nullable=True)

    usuario = relationship("Usuario", foreign_keys=[usuario_id], back_populates="bloqueios")
    criado_por = relationship("Usuario", foreign_keys=[criado_por_id])
