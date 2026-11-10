import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import require_role
from app.models.usuario import Usuario
from app.models.anamnese import Anamnese
from app.models.anotacao_sessao import AnotacaoSessao
from app.models.parecer_conclusivo import ParecerConclusivo

router = APIRouter()


@router.get("/prontuario/{paciente_id}", summary="Acesso ao prontuário clínico (Restrito à Doutora)")
def get_prontuario(
    paciente_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    """
    Rota clínica de prontuário. Estritamente bloqueada para o perfil Secretária (retorna HTTP 403).
    """
    return {
        "paciente_id": paciente_id,
        "mensagem": "Prontuário clínico acessível com sucesso pelo perfil autorizado."
    }


@router.get("/anamnese/{paciente_id}", summary="Acesso à anamnese do paciente (Restrito à Doutora)")
def get_anamnese(
    paciente_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    """
    Rota clínica de anamnese. Estritamente bloqueada para o perfil Secretária (retorna HTTP 403).
    """
    anamnese = db.query(Anamnese).filter(Anamnese.paciente_id == paciente_id).first()
    return anamnese or {"mensagem": "Anamnese ainda não cadastrada."}


@router.get("/anotacoes/{sessao_id}", summary="Acesso às anotações da sessão (Restrito à Doutora)")
def get_anotacao(
    sessao_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    """
    Rota clínica de anotações de evolução. Estritamente bloqueada para o perfil Secretária (retorna HTTP 403).
    """
    anotacao = db.query(AnotacaoSessao).filter(AnotacaoSessao.sessao_id == sessao_id).first()
    return anotacao or {"mensagem": "Nenhuma anotação registrada para esta sessão."}
