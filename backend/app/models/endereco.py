from sqlalchemy import Column, String, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class Endereco(BaseEntity):
    __tablename__ = "enderecos"

    paciente_id = Column(
        UUID(as_uuid=True),
        ForeignKey("pacientes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    titulo_local = Column(String(100), nullable=True)  # ex: Residência, Casa dos Avós
    cep = Column(String(20), nullable=False)
    logradouro = Column(String(255), nullable=False)
    numero = Column(String(50), nullable=False)
    bairro = Column(String(100), nullable=False)
    cidade = Column(String(100), nullable=False)
    estado = Column(String(50), nullable=False)

    paciente = relationship("Paciente", back_populates="enderecos")
