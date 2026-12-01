from datetime import datetime
from sqlalchemy import Column, Text, String, Integer, DateTime, ForeignKey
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

    # Dados Perinatais (Referência SINASC - opcionais)
    idade_gestacional = Column(Integer, nullable=True)  # em semanas
    peso_nascer = Column(Integer, nullable=True)        # em gramas
    apgar_1min = Column(Integer, nullable=True)         # 0 a 10
    apgar_5min = Column(Integer, nullable=True)         # 0 a 10

    # Contexto Social e Rede de Cuidado (Determinantes Sociais da Saúde - opcionais)
    rede_apoio_familiar = Column(Text, nullable=True)
    acesso_servicos_saude = Column(Text, nullable=True)
    ubs_referencia = Column(String(255), nullable=True)

    # Campo adicional para texto livre solicitado pelo usuário
    observacao = Column(Text, nullable=True)

    data_registro = Column(DateTime, default=datetime.utcnow, nullable=False)
    data_ultima_atualizacao = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    paciente = relationship("Paciente", back_populates="anamnese")
