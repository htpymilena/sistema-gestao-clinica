"""Adiciona identificação SUS/CNES/CNS/CBO, campos SINASC/CNDSS na anamnese, contrarreferência no parecer e auditoria de exportações

Revision ID: 006_interoperabilidade_e_identificacao
Revises: 005_tipo_sessao
Create Date: 2026-12-01 14:00:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '006_interoperabilidade_sus'
down_revision: Union[str, None] = '005_tipo_sessao'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Identificação opcional de profissionais (CNS e CBO)
    op.add_column('usuarios', sa.Column('cns', sa.String(length=20), nullable=True))
    op.add_column('usuarios', sa.Column('cbo', sa.String(length=10), nullable=True))

    # 2. Identificação opcional de pacientes (CPF e CNS)
    op.add_column('pacientes', sa.Column('cpf', sa.String(length=14), nullable=True))
    op.add_column('pacientes', sa.Column('cns', sa.String(length=20), nullable=True))
    op.create_index(op.f('ix_pacientes_cpf'), 'pacientes', ['cpf'], unique=False)
    op.create_index(op.f('ix_pacientes_cns'), 'pacientes', ['cns'], unique=False)

    # 3. Anamnese infantil (SINASC) e contexto social (DSS)
    op.add_column('anamneses', sa.Column('idade_gestacional', sa.Integer(), nullable=True))
    op.add_column('anamneses', sa.Column('peso_nascer', sa.Integer(), nullable=True))
    op.add_column('anamneses', sa.Column('apgar_1min', sa.Integer(), nullable=True))
    op.add_column('anamneses', sa.Column('apgar_5min', sa.Integer(), nullable=True))
    op.add_column('anamneses', sa.Column('rede_apoio_familiar', sa.Text(), nullable=True))
    op.add_column('anamneses', sa.Column('acesso_servicos_saude', sa.Text(), nullable=True))
    op.add_column('anamneses', sa.Column('ubs_referencia', sa.String(length=255), nullable=True))

    # 4. Encaminhamento e contrarreferência no parecer conclusivo
    op.add_column('pareceres_conclusivos', sa.Column('tipo_finalidade', sa.String(length=80), nullable=True))
    op.add_column('pareceres_conclusivos', sa.Column('unidade_saude_referencia', sa.String(length=255), nullable=True))

    # 5. Auditoria de exportações clínicas (PDF e HL7 FHIR R4)
    op.create_table(
        'auditoria_exportacoes',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('usuario_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('usuarios.id', ondelete='SET NULL'), nullable=True),
        sa.Column('paciente_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('pacientes.id', ondelete='CASCADE'), nullable=False),
        sa.Column('parecer_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('pareceres_conclusivos.id', ondelete='CASCADE'), nullable=False),
        sa.Column('formato', sa.String(length=30), nullable=False),
        sa.Column('perfil_usuario', sa.String(length=50), nullable=False),
        sa.Column('data_exportacao', sa.DateTime(), nullable=False),
        sa.Column('detalhes', sa.JSON(), nullable=True),
        sa.Column('status', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_auditoria_exportacoes_id'), 'auditoria_exportacoes', ['id'], unique=False)
    op.create_index(op.f('ix_auditoria_exportacoes_usuario_id'), 'auditoria_exportacoes', ['usuario_id'], unique=False)
    op.create_index(op.f('ix_auditoria_exportacoes_paciente_id'), 'auditoria_exportacoes', ['paciente_id'], unique=False)
    op.create_index(op.f('ix_auditoria_exportacoes_parecer_id'), 'auditoria_exportacoes', ['parecer_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_auditoria_exportacoes_parecer_id'), table_name='auditoria_exportacoes')
    op.drop_index(op.f('ix_auditoria_exportacoes_paciente_id'), table_name='auditoria_exportacoes')
    op.drop_index(op.f('ix_auditoria_exportacoes_usuario_id'), table_name='auditoria_exportacoes')
    op.drop_index(op.f('ix_auditoria_exportacoes_id'), table_name='auditoria_exportacoes')
    op.drop_table('auditoria_exportacoes')

    op.drop_column('pareceres_conclusivos', 'unidade_saude_referencia')
    op.drop_column('pareceres_conclusivos', 'tipo_finalidade')

    op.drop_column('anamneses', 'ubs_referencia')
    op.drop_column('anamneses', 'acesso_servicos_saude')
    op.drop_column('anamneses', 'rede_apoio_familiar')
    op.drop_column('anamneses', 'apgar_5min')
    op.drop_column('anamneses', 'apgar_1min')
    op.drop_column('anamneses', 'peso_nascer')
    op.drop_column('anamneses', 'idade_gestacional')

    op.drop_index(op.f('ix_pacientes_cns'), table_name='pacientes')
    op.drop_index(op.f('ix_pacientes_cpf'), table_name='pacientes')
    op.drop_column('pacientes', 'cns')
    op.drop_column('pacientes', 'cpf')

    op.drop_column('usuarios', 'cbo')
    op.drop_column('usuarios', 'cns')
