from datetime import datetime
from sqlalchemy import Column, Text, String, Date, DateTime, ForeignKey, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import BaseEntity


class ParecerConclusivo(BaseEntity):
    __tablename__ = "pareceres_conclusivos"

    paciente_id = Column(
        UUID(as_uuid=True),
        ForeignKey("pacientes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    usuario_id = Column(
        UUID(as_uuid=True),
        ForeignKey("usuarios.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    estado = Column(String(20), nullable=False, default="Rascunho")  # "Rascunho" ou "Emitido"
    data_emissao = Column(DateTime, nullable=True)

    # Identificação e finalidade
    escola = Column(String(255), nullable=True)
    serie = Column(String(100), nullable=True)
    tipo_finalidade = Column(String(80), nullable=True)
    unidade_saude_referencia = Column(String(255), nullable=True)
    finalidade = Column(Text, nullable=True)

    # Seções clínicas estruturadas
    historico_desenvolvimento = Column(Text, nullable=True)
    exame_estado_mental = Column(Text, nullable=True)
    hipotese_diagnostica = Column(Text, nullable=True)
    conduta_recomendacoes = Column(Text, nullable=True)

    # CID e autorização expressa do responsável
    cid_classificacao = Column(String(20), nullable=True)  # "CID-10" ou "CID-11"
    cid_codigo = Column(String(50), nullable=True)
    autorizacao_responsavel_id = Column(
        UUID(as_uuid=True),
        ForeignKey("responsaveis.id", ondelete="SET NULL"),
        nullable=True
    )
    autorizacao_responsavel_nome = Column(String(255), nullable=True)
    autorizacao_data = Column(Date, nullable=True)
    autorizacao_forma = Column(String(255), nullable=True)

    # Fotografia imutável capturada na emissão (JSON com paciente, responsáveis, idade na emissão, clínica e autenticação)
    fotografia_emissao = Column(JSON, nullable=True)

    # Legado preservado
    corpo_texto = Column(Text, nullable=True)

    paciente = relationship("Paciente", back_populates="pareceres")
    usuario = relationship("Usuario", foreign_keys=[usuario_id])
    responsavel_autorizacao = relationship("Responsavel", foreign_keys=[autorizacao_responsavel_id])
