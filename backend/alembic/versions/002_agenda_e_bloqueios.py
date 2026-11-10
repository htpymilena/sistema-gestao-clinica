"""Adiciona tabela bloqueios_agenda

Revision ID: 002_agenda_e_bloqueios
Revises: 001_initial_schema
Create Date: 2026-11-02 17:18:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '002_agenda_e_bloqueios'
down_revision: Union[str, None] = '001_initial_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'bloqueios_agenda',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('usuario_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('usuarios.id', ondelete='CASCADE'), nullable=False),
        sa.Column('criado_por_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('usuarios.id', ondelete='SET NULL'), nullable=True),
        sa.Column('data_hora_inicio', sa.DateTime(), nullable=False),
        sa.Column('data_hora_fim', sa.DateTime(), nullable=False),
        sa.Column('motivo', sa.String(length=255), nullable=True),
        sa.Column('status', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_bloqueios_agenda_id'), 'bloqueios_agenda', ['id'], unique=False)
    op.create_index(op.f('ix_bloqueios_agenda_usuario_id'), 'bloqueios_agenda', ['usuario_id'], unique=False)
    op.create_index(op.f('ix_bloqueios_agenda_data_hora_inicio'), 'bloqueios_agenda', ['data_hora_inicio'], unique=False)
    op.create_index(op.f('ix_bloqueios_agenda_data_hora_fim'), 'bloqueios_agenda', ['data_hora_fim'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_bloqueios_agenda_data_hora_fim'), table_name='bloqueios_agenda')
    op.drop_index(op.f('ix_bloqueios_agenda_data_hora_inicio'), table_name='bloqueios_agenda')
    op.drop_index(op.f('ix_bloqueios_agenda_usuario_id'), table_name='bloqueios_agenda')
    op.drop_index(op.f('ix_bloqueios_agenda_id'), table_name='bloqueios_agenda')
    op.drop_table('bloqueios_agenda')
