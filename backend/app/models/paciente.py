from datetime import datetime
from sqlalchemy import Column, String, Date, DateTime
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class Paciente(BaseEntity):
    __tablename__ = "pacientes"

    nome_completo = Column(String(255), nullable=False)
    data_nascimento = Column(Date, nullable=False)
    sexo = Column(String(20), nullable=False)
    cpf = Column(String(14), nullable=True, index=True)
    cns = Column(String(20), nullable=True, index=True)
    data_cadastro = Column(DateTime, default=datetime.utcnow, nullable=False)

    enderecos = relationship("Endereco", back_populates="paciente", cascade="all, delete-orphan")
    responsaveis = relationship("Responsavel", back_populates="paciente", cascade="all, delete-orphan")
    anamnese = relationship("Anamnese", back_populates="paciente", uselist=False, cascade="all, delete-orphan")
    sessoes = relationship("Sessao", back_populates="paciente", cascade="all, delete-orphan")
    pareceres = relationship("ParecerConclusivo", back_populates="paciente", cascade="all, delete-orphan")
