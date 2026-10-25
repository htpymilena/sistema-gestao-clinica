from sqlalchemy import Column, String, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class Responsavel(BaseEntity):
    __tablename__ = "responsaveis"

    paciente_id = Column(
        UUID(as_uuid=True),
        ForeignKey("pacientes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    nome_completo = Column(String(255), nullable=False)
    cpf = Column(String(20), nullable=False)
    contato = Column(String(50), nullable=False)
    parentesco = Column(String(50), nullable=False)

    paciente = relationship("Paciente", back_populates="responsaveis")
