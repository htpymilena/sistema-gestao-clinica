from datetime import datetime
from sqlalchemy import Column, Text, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class AnotacaoSessao(BaseEntity):
    __tablename__ = "anotacoes_sessao"

    sessao_id = Column(
        UUID(as_uuid=True),
        ForeignKey("sessoes.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True
    )
    tipo = Column(String(50), nullable=True)  # Avaliativa ou Interventiva (legado: NULL)
    texto_livre = Column(Text, nullable=False)
    data_registro = Column(DateTime, default=datetime.utcnow, nullable=False)

    sessao = relationship("Sessao", back_populates="anotacao")

