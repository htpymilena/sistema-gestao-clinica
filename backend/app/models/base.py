import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Boolean
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class BaseEntity(Base):
    """
    Classe base para todas as entidades do sistema com UUID e auditoria.
    """
    __abstract__ = True

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
        nullable=False
    )
    status = Column(
        Boolean,
        default=True,
        nullable=False
    )
    data_criacao = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
    data_atualizacao = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=True
    )
