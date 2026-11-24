import uuid
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.core.database import get_db
from app.api.deps import require_role
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.sessao import Sessao
from app.models.anamnese import Anamnese
from app.models.anotacao_sessao import AnotacaoSessao
from app.schemas.clinico import (
    AnamneseInput,
    AnamneseResponse,
    AnotacaoSessaoCreate,
    AnotacaoSessaoResponse,
    SessaoProntuarioResponse,
    ProntuarioPacienteResponse,
)

router = APIRouter()


@router.get(
    "/prontuario/{paciente_id}",
    response_model=ProntuarioPacienteResponse,
    summary="Acesso ao prontuário clínico agregado do paciente (Restrito à Doutora)"
)
def get_prontuario(
    paciente_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    """
    Retorna o prontuário agregado do paciente contendo dados demográficos essenciais,
    anamnese (se houver) e histórico completo de sessões com suas evoluções clínicas,
    ordenadas cronologicamente da mais recente para a mais antiga.
    """
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    # Anamnese
    anamnese = db.query(Anamnese).filter(Anamnese.paciente_id == paciente_id).first()
    anamnese_resp = AnamneseResponse.model_validate(anamnese) if anamnese else None

    # Sessões ordenadas por data_hora_inicio decrescente (desempate por id)
    sessoes = (
        db.query(Sessao)
        .filter(Sessao.paciente_id == paciente_id)
        .order_by(Sessao.data_hora_inicio.desc(), Sessao.id.desc())
        .all()
    )

    sessoes_resp: List[SessaoProntuarioResponse] = []
    for s in sessoes:
        evolucao_resp = None
        if s.anotacao:
            evolucao_resp = AnotacaoSessaoResponse.model_validate(s.anotacao)

        sessoes_resp.append(
            SessaoProntuarioResponse(
                id=s.id,
                paciente_id=s.paciente_id,
                usuario_id=s.usuario_id,
                doutora_nome=s.usuario.nome if s.usuario else None,
                data_hora_inicio=s.data_hora_inicio,
                data_hora_fim=s.data_hora_fim,
                status=s.status,
                evolucao=evolucao_resp
            )
        )

    return ProntuarioPacienteResponse(
        paciente_id=paciente.id,
        nome=paciente.nome_completo,
        data_nascimento=paciente.data_nascimento,
        sexo=paciente.sexo,
        status=paciente.status,
        anamnese=anamnese_resp,
        sessoes=sessoes_resp
    )


@router.get(
    "/anamnese/{paciente_id}",
    response_model=AnamneseResponse,
    summary="Consulta da anamnese clínica do paciente (Restrito à Doutora)"
)
def get_anamnese(
    paciente_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    anamnese = db.query(Anamnese).filter(Anamnese.paciente_id == paciente_id).first()
    if not anamnese:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Anamnese ainda não cadastrada para este paciente."
        )
    return anamnese


@router.put(
    "/anamnese/{paciente_id}",
    response_model=AnamneseResponse,
    summary="Cria ou atualiza a anamnese clínica do paciente (Restrito à Doutora)"
)
def upsert_anamnese(
    paciente_id: uuid.UUID,
    dados: AnamneseInput,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    """
    Gravação idempotente da anamnese única do paciente.
    Preserva a data_registro original em atualizações e atualiza data_ultima_atualizacao.
    """
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    anamnese = db.query(Anamnese).filter(Anamnese.paciente_id == paciente_id).first()
    agora = datetime.utcnow()

    if anamnese:
        # Atualização preservando data_registro
        anamnese.escolaridade = dados.escolaridade
        anamnese.tipo_parto = dados.tipo_parto
        anamnese.intercorrencias = dados.intercorrencias
        anamnese.seletividade_alimentar = dados.seletividade_alimentar
        anamnese.dificuldade_rotina = dados.dificuldade_rotina
        anamnese.sensibilidade_etiquetas = dados.sensibilidade_etiquetas
        anamnese.historico_familiar = dados.historico_familiar
        anamnese.adesao_regras = dados.adesao_regras
        anamnese.observacao = dados.observacao
        anamnese.data_ultima_atualizacao = agora
    else:
        # Primeiro registro
        anamnese = Anamnese(
            paciente_id=paciente_id,
            escolaridade=dados.escolaridade,
            tipo_parto=dados.tipo_parto,
            intercorrencias=dados.intercorrencias,
            seletividade_alimentar=dados.seletividade_alimentar,
            dificuldade_rotina=dados.dificuldade_rotina,
            sensibilidade_etiquetas=dados.sensibilidade_etiquetas,
            historico_familiar=dados.historico_familiar,
            adesao_regras=dados.adesao_regras,
            observacao=dados.observacao,
            data_registro=agora,
            data_ultima_atualizacao=agora
        )
        db.add(anamnese)

    try:
        db.commit()
        db.refresh(anamnese)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Conflito na persistência da anamnese. Já existe um registro para este paciente."
        )

    return anamnese


@router.post(
    "/prontuario/{paciente_id}/sessoes/{sessao_id}/anotacao",
    response_model=AnotacaoSessaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra evolução clínica para uma sessão realizada (Restrito à Doutora)"
)
def create_evolucao_sessao(
    paciente_id: uuid.UUID,
    sessao_id: uuid.UUID,
    dados: AnotacaoSessaoCreate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    """
    Registra uma única evolução em texto livre para uma sessão com status 'Realizada'.
    Valida a existência e compatibilidade do paciente e da sessão.
    Rejeita duplicações e sessões com outros status.
    """
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    sessao = db.query(Sessao).filter(Sessao.id == sessao_id).first()
    if not sessao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sessão não encontrada."
        )

    if sessao.paciente_id != paciente_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="A sessão informada não pertence ao paciente indicado."
        )

    if sessao.status != "Realizada":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Evolução só pode ser registrada em sessão com status 'Realizada'. Status atual da sessão: '{sessao.status}'."
        )

    # Verificar unicidade da anotação
    existente = db.query(AnotacaoSessao).filter(AnotacaoSessao.sessao_id == sessao_id).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe uma evolução clínica registrada para esta sessão."
        )

    anotacao = AnotacaoSessao(
        sessao_id=sessao_id,
        tipo=dados.tipo,
        texto_livre=dados.texto_livre,
        data_registro=datetime.utcnow()
    )
    db.add(anotacao)

    try:
        db.commit()
        db.refresh(anotacao)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Conflito ao registrar evolução clínica para a sessão informada."
        )

    return anotacao


@router.get(
    "/anotacoes/{sessao_id}",
    response_model=AnotacaoSessaoResponse,
    summary="Acesso às anotações da sessão (Restrito à Doutora)"
)
def get_anotacao(
    sessao_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    sessao = db.query(Sessao).filter(Sessao.id == sessao_id).first()
    if not sessao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sessão não encontrada."
        )

    anotacao = db.query(AnotacaoSessao).filter(AnotacaoSessao.sessao_id == sessao_id).first()
    if not anotacao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Nenhuma anotação registrada para esta sessão."
        )
    return anotacao
