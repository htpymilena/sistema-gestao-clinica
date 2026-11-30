"""Adiciona coluna tipo_sessao na tabela sessoes

Revision ID: 005_tipo_sessao
Revises: 004_expansao_parecer_conclusivo
Create Date: 2026-11-30 15:52:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '005_tipo_sessao'
down_revision: Union[str, None] = '004_expansao_parecer_conclusivo'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'sessoes',
        sa.Column('tipo_sessao', sa.String(length=50), nullable=True, server_default='Interventiva')
    )


def downgrade() -> None:
    op.drop_column('sessoes', 'tipo_sessao')
