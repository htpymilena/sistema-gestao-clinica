import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import require_role
from app.models.usuario import Usuario
from app.models.bloqueio_agenda import BloqueioAgenda
from app.schemas.bloqueio import BloqueioCreate, BloqueioResponse
from app.services.agenda_service import verificar_conflito_horario

router = APIRouter()


@router.post("", response_model=BloqueioResponse, status_code=status.HTTP_201_CREATED, summary="Registra um novo bloqueio de horário por intervalo")
def create_bloqueio(
    dados: BloqueioCreate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    """
    Cria um bloqueio de intervalo de tempo (início e término) na agenda da profissional.
    Secretárias ou Doutoras podem criar bloqueios.
    """
    doutora = db.query(Usuario).filter(Usuario.id == dados.usuario_id).first()
    if not doutora:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profissional indicada não encontrada."
        )
    if doutora.role != "Doutora":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O usuário selecionado para o bloqueio de agenda deve possuir o perfil Doutora."
        )

    # Verifica conflito (normaliza para naive datetime se houver tzinfo)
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

    novo_bloqueio = BloqueioAgenda(
        usuario_id=dados.usuario_id,
        criado_por_id=current_user.id,
        data_hora_inicio=inicio,
        data_hora_fim=fim,
        motivo=dados.motivo,
        status=True
    )
    db.add(novo_bloqueio)
    db.commit()
    db.refresh(novo_bloqueio)

    return BloqueioResponse(
        id=novo_bloqueio.id,
        usuario_id=novo_bloqueio.usuario_id,
        doutora_nome=doutora.nome,
        criado_por_id=novo_bloqueio.criado_por_id,
        criador_nome=current_user.nome,
        data_hora_inicio=novo_bloqueio.data_hora_inicio,
        data_hora_fim=novo_bloqueio.data_hora_fim,
        motivo=novo_bloqueio.motivo,
        status=novo_bloqueio.status,
        data_criacao=novo_bloqueio.data_criacao
    )


@router.delete("/{bloqueio_id}", summary="Inativa ou cancela um bloqueio de horário existente")
def delete_bloqueio(
    bloqueio_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    bloqueio = db.query(BloqueioAgenda).filter(BloqueioAgenda.id == bloqueio_id).first()
    if not bloqueio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bloqueio de agenda não encontrado."
        )

    bloqueio.status = False
    db.commit()

    return {"message": "Bloqueio de horário cancelado com sucesso e intervalo liberado para agendamentos."}
