import uuid
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from app.models.sessao import Sessao
from app.models.bloqueio_agenda import BloqueioAgenda


def verificar_conflito_horario(
    db: Session,
    usuario_id: uuid.UUID,
    inicio: datetime,
    fim: datetime,
    ignore_sessao_id: Optional[uuid.UUID] = None
) -> Optional[str]:
    """
    Verifica se existe sobreposição de horários para a profissional informada:
    1. Com outras sessões ativas (status diferente de 'Cancelada').
    2. Com intervalos de bloqueio de agenda ativos (status = True).
    Retorna uma string com a descrição do conflito, ou None se o horário estiver livre.
    """
    # 1. Verifica sobreposição com sessões ativas
    query_sessao = db.query(Sessao).filter(
        Sessao.usuario_id == usuario_id,
        Sessao.status != "Cancelada",
        Sessao.data_hora_inicio < fim,
        Sessao.data_hora_fim > inicio
    )
    if ignore_sessao_id:
        query_sessao = query_sessao.filter(Sessao.id != ignore_sessao_id)

    sessao_conflitante = query_sessao.first()
    if sessao_conflitante:
        fmt_ini = sessao_conflitante.data_hora_inicio.strftime("%H:%M")
        fmt_fim = sessao_conflitante.data_hora_fim.strftime("%H:%M")
        fmt_data = sessao_conflitante.data_hora_inicio.strftime("%d/%m/%Y")
        return f"Conflito de horário: já existe uma sessão agendada para {fmt_data} das {fmt_ini} às {fmt_fim}."

    # 2. Verifica sobreposição com bloqueios de agenda
    bloqueio_conflitante = db.query(BloqueioAgenda).filter(
        BloqueioAgenda.usuario_id == usuario_id,
        BloqueioAgenda.status == True,
        BloqueioAgenda.data_hora_inicio < fim,
        BloqueioAgenda.data_hora_fim > inicio
    ).first()

    if bloqueio_conflitante:
        fmt_ini = bloqueio_conflitante.data_hora_inicio.strftime("%H:%M")
        fmt_fim = bloqueio_conflitante.data_hora_fim.strftime("%H:%M")
        fmt_data = bloqueio_conflitante.data_hora_inicio.strftime("%d/%m/%Y")
        motivo_str = f" ({bloqueio_conflitante.motivo})" if bloqueio_conflitante.motivo else ""
        return f"Horário indisponível: existe um bloqueio de agenda em {fmt_data} das {fmt_ini} às {fmt_fim}{motivo_str}."

    return None
