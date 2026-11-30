"""Expansão da tabela pareceres_conclusivos para seções clínicas, estado, autoria, CID e fotografia

Revision ID: 004_expansao_parecer_conclusivo
Revises: 003_tipo_anotacao
Create Date: 2026-11-27 16:30:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '004_expansao_parecer_conclusivo'
down_revision: Union[str, None] = '003_tipo_anotacao'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Alterar corpo_texto e data_emissao para nullable
    op.alter_column('pareceres_conclusivos', 'corpo_texto',
                    existing_type=sa.Text(),
                    nullable=True)
    op.alter_column('pareceres_conclusivos', 'data_emissao',
                    existing_type=sa.DateTime(),
                    nullable=True)

    # 2. Adicionar novas colunas
    op.add_column('pareceres_conclusivos', sa.Column('estado', sa.String(length=20), nullable=False, server_default='Rascunho'))
    op.add_column('pareceres_conclusivos', sa.Column('usuario_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('usuarios.id', ondelete='SET NULL'), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('escola', sa.String(length=255), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('serie', sa.String(length=100), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('finalidade', sa.Text(), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('historico_desenvolvimento', sa.Text(), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('exame_estado_mental', sa.Text(), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('hipotese_diagnostica', sa.Text(), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('conduta_recomendacoes', sa.Text(), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('cid_classificacao', sa.String(length=20), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('cid_codigo', sa.String(length=50), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('autorizacao_responsavel_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('responsaveis.id', ondelete='SET NULL'), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('autorizacao_responsavel_nome', sa.String(length=255), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('autorizacao_data', sa.Date(), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('autorizacao_forma', sa.String(length=255), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('fotografia_emissao', sa.JSON(), nullable=True))

    op.create_index(op.f('ix_pareceres_conclusivos_usuario_id'), 'pareceres_conclusivos', ['usuario_id'], unique=False)

    # 3. Atualizar registros existentes legados (que tenham data_emissao preenchida) para 'Emitido'
    op.execute("UPDATE pareceres_conclusivos SET estado = 'Emitido' WHERE corpo_texto IS NOT NULL AND data_emissao IS NOT NULL")


def downgrade() -> None:
    op.drop_index(op.f('ix_pareceres_conclusivos_usuario_id'), table_name='pareceres_conclusivos')
    op.drop_column('pareceres_conclusivos', 'fotografia_emissao')
    op.drop_column('pareceres_conclusivos', 'autorizacao_forma')
    op.drop_column('pareceres_conclusivos', 'autorizacao_data')
    op.drop_column('pareceres_conclusivos', 'autorizacao_responsavel_nome')
    op.drop_column('pareceres_conclusivos', 'autorizacao_responsavel_id')
    op.drop_column('pareceres_conclusivos', 'cid_codigo')
    op.drop_column('pareceres_conclusivos', 'cid_classificacao')
    op.drop_column('pareceres_conclusivos', 'conduta_recomendacoes')
    op.drop_column('pareceres_conclusivos', 'hipotese_diagnostica')
    op.drop_column('pareceres_conclusivos', 'exame_estado_mental')
    op.drop_column('pareceres_conclusivos', 'historico_desenvolvimento')
    op.drop_column('pareceres_conclusivos', 'finalidade')
    op.drop_column('pareceres_conclusivos', 'serie')
    op.drop_column('pareceres_conclusivos', 'escola')
    op.drop_column('pareceres_conclusivos', 'usuario_id')
    op.drop_column('pareceres_conclusivos', 'estado')
