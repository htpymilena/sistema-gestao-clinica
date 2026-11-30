import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import require_role
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.sessao import Sessao
from app.schemas.sessao import (
    SessaoCreate,
    SessaoStatusUpdate,
    SessaoReschedule,
    SessaoOperacionalResponse,
    SessaoClinicaResponse
)
from app.services.agenda_service import verificar_conflito_horario

router = APIRouter()


@router.post("", response_model=SessaoOperacionalResponse, status_code=status.HTTP_201_CREATED, summary="Agenda uma nova sessão")
def create_sessao(
    dados: SessaoCreate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    """
    Agenda uma nova sessão para o paciente com a profissional informada.
    Verifica a existência das entidades e previne conflitos de horário.
    """
    # 1. Valida paciente
    paciente = db.query(Paciente).filter(Paciente.id == dados.paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )
    if not paciente.status:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Não é possível agendar sessão para um paciente inativo."
        )

    # 2. Valida profissional (doutora)
    doutora = db.query(Usuario).filter(Usuario.id == dados.usuario_id).first()
    if not doutora:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profissional responsável não encontrada."
        )
    if doutora.role != "Doutora":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O usuário selecionado para conduzir a sessão deve possuir o perfil Doutora."
        )
    if not doutora.status:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A profissional selecionada está inativa no sistema."
        )

    # 3. Validação de conflitos de horário (normaliza para naive datetime se houver tzinfo)
    inicio = dados.data_hora_inicio.replace(tzinfo=None) if dados.data_hora_inicio.tzinfo else dados.data_hora_inicio
    fim = dados.data_hora_fim.replace(tzinfo=None) if dados.data_hora_fim.tzinfo else dados.data_hora_fim

    conflito = verificar_conflito_horario(
        db=db,
        usuario_id=dados.usuario_id,
        inicio=inicio,
        fim=fim
    )
    if conflito:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=conflito
        )

    # 4. Criação da sessão
    nova_sessao = Sessao(
        paciente_id=dados.paciente_id,
        usuario_id=dados.usuario_id,
        data_hora_inicio=inicio,
        data_hora_fim=fim,
        status="Agendada",
        tipo_sessao=dados.tipo_sessao or "Interventiva"
    )
    db.add(nova_sessao)
    db.commit()
    db.refresh(nova_sessao)

    return SessaoOperacionalResponse(
        id=nova_sessao.id,
        paciente_id=nova_sessao.paciente_id,
        paciente_nome=paciente.nome_completo,
        usuario_id=nova_sessao.usuario_id,
        doutora_nome=doutora.nome,
        data_hora_inicio=nova_sessao.data_hora_inicio,
        data_hora_fim=nova_sessao.data_hora_fim,
        status=nova_sessao.status,
        data_criacao=nova_sessao.data_criacao,
        tipo_sessao=nova_sessao.tipo_sessao or "Interventiva"
    )


@router.patch("/{sessao_id}/status", response_model=SessaoOperacionalResponse, summary="Atualiza o status da sessão")
def update_sessao_status(
    sessao_id: uuid.UUID,
    payload: SessaoStatusUpdate,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    """
    Atualiza o status de uma sessão (Agendada, Realizada, Falta, Cancelada).
    """
    sessao = db.query(Sessao).filter(Sessao.id == sessao_id).first()
    if not sessao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sessão não encontrada."
        )

    sessao.status = payload.status
    db.commit()
    db.refresh(sessao)

    tipo = sessao.tipo_sessao or (sessao.anotacao.tipo if sessao.anotacao and sessao.anotacao.tipo else "Interventiva")

    return SessaoOperacionalResponse(
        id=sessao.id,
        paciente_id=sessao.paciente_id,
        paciente_nome=sessao.paciente.nome_completo if sessao.paciente else None,
        usuario_id=sessao.usuario_id,
        doutora_nome=sessao.usuario.nome if sessao.usuario else None,
        data_hora_inicio=sessao.data_hora_inicio,
        data_hora_fim=sessao.data_hora_fim,
        status=sessao.status,
        data_criacao=sessao.data_criacao,
        tipo_sessao=tipo
    )


@router.patch("/{sessao_id}/remarcar", response_model=SessaoOperacionalResponse, summary="Remarca data e horário de uma sessão")
def reschedule_sessao(
    sessao_id: uuid.UUID,
    payload: SessaoReschedule,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    """
    Remarca uma sessão para nova data/horário (início e término).
    Sessões já realizadas não podem ser remarcadas.
    Verifica conflito com outras sessões ativas e bloqueios.
    Ao remarcar, reseta o status para 'Agendada' por padrão.
    """
    sessao = db.query(Sessao).filter(Sessao.id == sessao_id).first()
    if not sessao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sessão não encontrada."
        )

    if sessao.status == "Realizada":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Não é possível remarcar uma sessão que já foi realizada."
        )

    # Conflito ignorando a própria sessão sendo remarcada (normaliza para naive datetime se houver tzinfo)
    inicio = payload.data_hora_inicio.replace(tzinfo=None) if payload.data_hora_inicio.tzinfo else payload.data_hora_inicio
    fim = payload.data_hora_fim.replace(tzinfo=None) if payload.data_hora_fim.tzinfo else payload.data_hora_fim

    conflito = verificar_conflito_horario(
        db=db,
        usuario_id=sessao.usuario_id,
        inicio=inicio,
        fim=fim,
        ignore_sessao_id=sessao.id
    )
    if conflito:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=conflito
        )

    sessao.data_hora_inicio = inicio
    sessao.data_hora_fim = fim
    sessao.status = payload.status or "Agendada"
    db.commit()
    db.refresh(sessao)

    tipo = sessao.tipo_sessao or (sessao.anotacao.tipo if sessao.anotacao and sessao.anotacao.tipo else "Interventiva")

    return SessaoOperacionalResponse(
        id=sessao.id,
        paciente_id=sessao.paciente_id,
        paciente_nome=sessao.paciente.nome_completo if sessao.paciente else None,
        usuario_id=sessao.usuario_id,
        doutora_nome=sessao.usuario.nome if sessao.usuario else None,
        data_hora_inicio=sessao.data_hora_inicio,
        data_hora_fim=sessao.data_hora_fim,
        status=sessao.status,
        data_criacao=sessao.data_criacao,
        tipo_sessao=tipo
    )


@router.get("/{sessao_id}", summary="Obtém detalhes de uma sessão")
def get_sessao_details(
    sessao_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    sessao = db.query(Sessao).filter(Sessao.id == sessao_id).first()
    if not sessao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sessão não encontrada."
        )

    tipo = sessao.tipo_sessao or (sessao.anotacao.tipo if sessao.anotacao and sessao.anotacao.tipo else "Interventiva")

    if current_user.role == "Doutora":
        return SessaoClinicaResponse(
            id=sessao.id,
            paciente_id=sessao.paciente_id,
            paciente_nome=sessao.paciente.nome_completo if sessao.paciente else None,
            usuario_id=sessao.usuario_id,
            doutora_nome=sessao.usuario.nome if sessao.usuario else None,
            data_hora_inicio=sessao.data_hora_inicio,
            data_hora_fim=sessao.data_hora_fim,
            status=sessao.status,
            data_criacao=sessao.data_criacao,
            tipo_sessao=tipo,
            tem_anotacao=bool(sessao.anotacao),
            anotacao_id=sessao.anotacao.id if sessao.anotacao else None
        )

    return SessaoOperacionalResponse(
        id=sessao.id,
        paciente_id=sessao.paciente_id,
        paciente_nome=sessao.paciente.nome_completo if sessao.paciente else None,
        usuario_id=sessao.usuario_id,
        doutora_nome=sessao.usuario.nome if sessao.usuario else None,
        data_hora_inicio=sessao.data_hora_inicio,
        data_hora_fim=sessao.data_hora_fim,
        status=sessao.status,
        data_criacao=sessao.data_criacao,
        tipo_sessao=tipo
    )
