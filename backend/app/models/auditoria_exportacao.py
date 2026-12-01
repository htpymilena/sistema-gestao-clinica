from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class AuditoriaExportacao(BaseEntity):
    """Registro de auditoria de exportações de documentos clínicos (PDF e HL7 FHIR R4)."""
    __tablename__ = "auditoria_exportacoes"

    usuario_id = Column(
        UUID(as_uuid=True),
        ForeignKey("usuarios.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    paciente_id = Column(
        UUID(as_uuid=True),
        ForeignKey("pacientes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    parecer_id = Column(
        UUID(as_uuid=True),
        ForeignKey("pareceres_conclusivos.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    formato = Column(String(30), nullable=False)  # "FHIR_R4" ou "PDF"
    perfil_usuario = Column(String(50), nullable=False)
    data_exportacao = Column(DateTime, default=datetime.utcnow, nullable=False)
    detalhes = Column(JSON, nullable=True)

    usuario = relationship("Usuario", foreign_keys=[usuario_id])
    paciente = relationship("Paciente", foreign_keys=[paciente_id])
    parecer = relationship("ParecerConclusivo", foreign_keys=[parecer_id])
