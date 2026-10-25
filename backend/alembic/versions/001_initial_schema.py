"""Initial schema with all domain entities

Revision ID: 001_initial_schema
Revises: 
Create Date: 2026-10-18 17:30:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '001_initial_schema'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Tabela usuarios
    op.create_table(
        'usuarios',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('nome', sa.String(length=255), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('senha', sa.String(length=255), nullable=False),
        sa.Column('role', sa.String(length=50), nullable=False),
        sa.Column('status', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_usuarios_email'), 'usuarios', ['email'], unique=True)
    op.create_index(op.f('ix_usuarios_id'), 'usuarios', ['id'], unique=False)

    # 2. Tabela pacientes
    op.create_table(
        'pacientes',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('nome_completo', sa.String(length=255), nullable=False),
        sa.Column('data_nascimento', sa.Date(), nullable=False),
        sa.Column('sexo', sa.String(length=20), nullable=False),
        sa.Column('data_cadastro', sa.DateTime(), nullable=False),
        sa.Column('status', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_pacientes_id'), 'pacientes', ['id'], unique=False)

    # 3. Tabela enderecos
    op.create_table(
        'enderecos',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('paciente_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('pacientes.id', ondelete='CASCADE'), nullable=False),
        sa.Column('titulo_local', sa.String(length=100), nullable=True),
        sa.Column('cep', sa.String(length=20), nullable=False),
        sa.Column('logradouro', sa.String(length=255), nullable=False),
        sa.Column('numero', sa.String(length=50), nullable=False),
        sa.Column('bairro', sa.String(length=100), nullable=False),
        sa.Column('cidade', sa.String(length=100), nullable=False),
        sa.Column('estado', sa.String(length=50), nullable=False),
        sa.Column('status', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_enderecos_id'), 'enderecos', ['id'], unique=False)
    op.create_index(op.f('ix_enderecos_paciente_id'), 'enderecos', ['paciente_id'], unique=False)

    # 4. Tabela responsaveis
    op.create_table(
        'responsaveis',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('paciente_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('pacientes.id', ondelete='CASCADE'), nullable=False),
        sa.Column('nome_completo', sa.String(length=255), nullable=False),
        sa.Column('cpf', sa.String(length=20), nullable=False),
        sa.Column('contato', sa.String(length=50), nullable=False),
        sa.Column('parentesco', sa.String(length=50), nullable=False),
        sa.Column('status', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_responsaveis_id'), 'responsaveis', ['id'], unique=False)
    op.create_index(op.f('ix_responsaveis_paciente_id'), 'responsaveis', ['paciente_id'], unique=False)

    # 5. Tabela anamneses
    op.create_table(
        'anamneses',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('paciente_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('pacientes.id', ondelete='CASCADE'), nullable=False),
        sa.Column('escolaridade', sa.Text(), nullable=True),
        sa.Column('tipo_parto', sa.Text(), nullable=True),
        sa.Column('intercorrencias', sa.Text(), nullable=True),
        sa.Column('seletividade_alimentar', sa.Text(), nullable=True),
        sa.Column('dificuldade_rotina', sa.Text(), nullable=True),
        sa.Column('sensibilidade_etiquetas', sa.Text(), nullable=True),
        sa.Column('historico_familiar', sa.Text(), nullable=True),
        sa.Column('adesao_regras', sa.Text(), nullable=True),
        sa.Column('observacao', sa.Text(), nullable=True),
        sa.Column('data_registro', sa.DateTime(), nullable=False),
        sa.Column('data_ultima_atualizacao', sa.DateTime(), nullable=False),
        sa.Column('status', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_anamneses_id'), 'anamneses', ['id'], unique=False)
    op.create_index(op.f('ix_anamneses_paciente_id'), 'anamneses', ['paciente_id'], unique=True)

    # 6. Tabela sessoes
    op.create_table(
        'sessoes',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('paciente_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('pacientes.id', ondelete='CASCADE'), nullable=False),
        sa.Column('usuario_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('usuarios.id'), nullable=False),
        sa.Column('data_hora_inicio', sa.DateTime(), nullable=False),
        sa.Column('data_hora_fim', sa.DateTime(), nullable=False),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='Agendada'),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_sessoes_id'), 'sessoes', ['id'], unique=False)
    op.create_index(op.f('ix_sessoes_paciente_id'), 'sessoes', ['paciente_id'], unique=False)
    op.create_index(op.f('ix_sessoes_usuario_id'), 'sessoes', ['usuario_id'], unique=False)

    # 7. Tabela anotacoes_sessao
    op.create_table(
        'anotacoes_sessao',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('sessao_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('sessoes.id', ondelete='CASCADE'), nullable=False),
        sa.Column('texto_livre', sa.Text(), nullable=False),
        sa.Column('data_registro', sa.DateTime(), nullable=False),
        sa.Column('status', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_anotacoes_sessao_id'), 'anotacoes_sessao', ['id'], unique=False)
    op.create_index(op.f('ix_anotacoes_sessao_sessao_id'), 'anotacoes_sessao', ['sessao_id'], unique=True)

    # 8. Tabela pareceres_conclusivos
    op.create_table(
        'pareceres_conclusivos',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('paciente_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('pacientes.id', ondelete='CASCADE'), nullable=False),
        sa.Column('corpo_texto', sa.Text(), nullable=False),
        sa.Column('data_emissao', sa.DateTime(), nullable=False),
        sa.Column('status', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index(op.f('ix_pareceres_conclusivos_id'), 'pareceres_conclusivos', ['id'], unique=False)
    op.create_index(op.f('ix_pareceres_conclusivos_paciente_id'), 'pareceres_conclusivos', ['paciente_id'], unique=False)


def downgrade() -> None:
    op.drop_table('pareceres_conclusivos')
    op.drop_table('anotacoes_sessao')
    op.drop_table('sessoes')
    op.drop_table('anamneses')
    op.drop_table('responsaveis')
    op.drop_table('enderecos')
    op.drop_table('pacientes')
    op.drop_table('usuarios')
