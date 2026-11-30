import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.api.deps import require_role
from app.models.usuario import Usuario
from app.models.sessao import Sessao
from app.models.bloqueio_agenda import BloqueioAgenda
from app.schemas.sessao import SessaoOperacionalResponse, SessaoClinicaResponse
from app.schemas.bloqueio import BloqueioResponse
from app.schemas.user import UserResponse

router = APIRouter()


class AgendaResponse(BaseModel):
    sessoes: List[SessaoOperacionalResponse]
    bloqueios: List[BloqueioResponse]


@router.get("", response_model=AgendaResponse, summary="Consulta a grade de agenda (sessões e bloqueios) por período")
def get_agenda(
    data_inicio: datetime = Query(..., description="Data/hora inicial do período (ISO-8601)"),
    data_fim: datetime = Query(..., description="Data/hora final do período (ISO-8601)"),
    usuario_id: Optional[uuid.UUID] = Query(None, description="Filtro opcional para uma doutora específica"),
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    """
    Retorna a lista de sessões e bloqueios agendados no intervalo temporal informado.
    - Se o usuário for Secretária: os dados de sessão não contêm nenhuma informação clínica.
    - Se o usuário for Doutora: apenas dados autorizados são exibidos com suporte a identificação clínica.
    """
    inicio = data_inicio.replace(tzinfo=None) if data_inicio.tzinfo else data_inicio
    fim = data_fim.replace(tzinfo=None) if data_fim.tzinfo else data_fim

    if fim <= inicio:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A data final da consulta deve ser posterior à data inicial."
        )

    # Consulta de sessões
    sessao_query = db.query(Sessao).filter(
        Sessao.data_hora_inicio < fim,
        Sessao.data_hora_fim > inicio
    )
    if usuario_id:
        sessao_query = sessao_query.filter(Sessao.usuario_id == usuario_id)

    sessoes_db = sessao_query.order_by(Sessao.data_hora_inicio.asc()).all()

    sessoes_out: List[SessaoOperacionalResponse] = []
    for s in sessoes_db:
        tipo = s.tipo_sessao or (s.anotacao.tipo if s.anotacao and s.anotacao.tipo else "Interventiva")
        # Se for Doutora, pode verificar se há anotação
        if current_user.role == "Doutora":
            sessoes_out.append(
                SessaoClinicaResponse(
                    id=s.id,
                    paciente_id=s.paciente_id,
                    paciente_nome=s.paciente.nome_completo if s.paciente else None,
                    usuario_id=s.usuario_id,
                    doutora_nome=s.usuario.nome if s.usuario else None,
                    data_hora_inicio=s.data_hora_inicio,
                    data_hora_fim=s.data_hora_fim,
                    status=s.status,
                    data_criacao=s.data_criacao,
                    tipo_sessao=tipo,
                    tem_anotacao=bool(s.anotacao),
                    anotacao_id=s.anotacao.id if s.anotacao else None
                )
            )
        else:
            # Secretária / Administração: dados estritamente operacionais
            sessoes_out.append(
                SessaoOperacionalResponse(
                    id=s.id,
                    paciente_id=s.paciente_id,
                    paciente_nome=s.paciente.nome_completo if s.paciente else None,
                    usuario_id=s.usuario_id,
                    doutora_nome=s.usuario.nome if s.usuario else None,
                    data_hora_inicio=s.data_hora_inicio,
                    data_hora_fim=s.data_hora_fim,
                    status=s.status,
                    data_criacao=s.data_criacao,
                    tipo_sessao=tipo
                )
            )

    # Consulta de bloqueios
    bloqueio_query = db.query(BloqueioAgenda).filter(
        BloqueioAgenda.status == True,
        BloqueioAgenda.data_hora_inicio < fim,
        BloqueioAgenda.data_hora_fim > inicio
    )
    if usuario_id:
        bloqueio_query = bloqueio_query.filter(BloqueioAgenda.usuario_id == usuario_id)

    bloqueios_db = bloqueio_query.order_by(BloqueioAgenda.data_hora_inicio.asc()).all()

    bloqueios_out = [
        BloqueioResponse(
            id=b.id,
            usuario_id=b.usuario_id,
            doutora_nome=b.usuario.nome if b.usuario else None,
            criado_por_id=b.criado_por_id,
            criador_nome=b.criado_por.nome if b.criado_por else None,
            data_hora_inicio=b.data_hora_inicio,
            data_hora_fim=b.data_hora_fim,
            motivo=b.motivo,
            status=b.status,
            data_criacao=b.data_criacao
        )
        for b in bloqueios_db
    ]

    return AgendaResponse(sessoes=sessoes_out, bloqueios=bloqueios_out)


@router.get("/doutoras", response_model=List[UserResponse], summary="Lista todas as profissionais com perfil Doutora ativas")
def list_doutoras(
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    """
    Retorna a lista de usuárias com perfil Doutora para preenchimento de seletores de agenda.
    """
    doutoras = db.query(Usuario).filter(
        Usuario.role == "Doutora",
        Usuario.status == True
    ).order_by(Usuario.nome.asc()).all()
    return doutoras
