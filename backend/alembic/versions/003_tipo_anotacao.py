"""Adiciona coluna tipo na tabela anotacoes_sessao

Revision ID: 003_tipo_anotacao
Revises: 002_agenda_e_bloqueios
Create Date: 2026-11-24 15:30:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '003_tipo_anotacao'
down_revision: Union[str, None] = '002_agenda_e_bloqueios'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'anotacoes_sessao',
        sa.Column('tipo', sa.String(length=50), nullable=True)
    )


def downgrade() -> None:
    op.drop_column('anotacoes_sessao', 'tipo')
