from sqlalchemy import Column, String
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class Usuario(BaseEntity):
    __tablename__ = "usuarios"

    nome = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    senha = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False)  # Secretária, Doutora, Administração
    cns = Column(String(20), nullable=True)
    cbo = Column(String(10), nullable=True)

    sessoes = relationship("Sessao", back_populates="usuario")
    bloqueios = relationship(
        "BloqueioAgenda",
        foreign_keys="[BloqueioAgenda.usuario_id]",
        back_populates="usuario"
    )
