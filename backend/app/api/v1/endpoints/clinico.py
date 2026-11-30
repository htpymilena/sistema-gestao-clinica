import re
import unicodedata
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

# Fuso horário oficial de Brasília (UTC-3)
BR_TZ = timezone(timedelta(hours=-3))

def get_brasilia_now() -> datetime:
    """Retorna o datetime atual no fuso horário oficial de Brasília (UTC-3)."""
    return datetime.now(BR_TZ)

from app.core.database import get_db
from app.api.deps import require_role
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.sessao import Sessao
from app.models.anamnese import Anamnese
from app.models.anotacao_sessao import AnotacaoSessao
from app.models.parecer_conclusivo import ParecerConclusivo
from app.models.responsavel import Responsavel
from app.core.config import settings
from app.services.pdf_service import gerar_pdf_parecer
from app.schemas.clinico import (
    AnamneseInput,
    AnamneseResponse,
    AnotacaoSessaoCreate,
    AnotacaoSessaoResponse,
    SessaoProntuarioResponse,
    ProntuarioPacienteResponse,
)
from app.schemas.parecer import (
    ParecerInput,
    ParecerEmitirInput,
    ParecerListItemResponse,
    ParecerDetailResponse,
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


# =====================================================================
# Rotas de Pareceres Conclusivos (Restritas à Doutora)
# =====================================================================

@router.get(
    "/pacientes/{paciente_id}/pareceres",
    response_model=List[ParecerListItemResponse],
    summary="Listar pareceres conclusivos do paciente (Restrito à Doutora)"
)
def list_pareceres_paciente(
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

    pareceres = (
        db.query(ParecerConclusivo)
        .filter(ParecerConclusivo.paciente_id == paciente_id)
        .order_by(ParecerConclusivo.data_criacao.desc())
        .all()
    )

    resultados = []
    for p in pareceres:
        resultados.append(
            ParecerListItemResponse(
                id=p.id,
                paciente_id=p.paciente_id,
                usuario_id=p.usuario_id,
                doutora_nome=p.usuario.nome if p.usuario else None,
                estado=p.estado,
                finalidade=p.finalidade,
                data_emissao=p.data_emissao,
                data_criacao=p.data_criacao,
                data_atualizacao=p.data_atualizacao,
            )
        )
    return resultados


@router.post(
    "/pacientes/{paciente_id}/pareceres",
    response_model=ParecerDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Criar rascunho de parecer conclusivo para o paciente (Restrito à Doutora)"
)
def create_parecer_rascunho(
    paciente_id: uuid.UUID,
    dados: ParecerInput,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    # Validar responsável caso ID tenha sido informado
    resp_nome = dados.autorizacao_responsavel_nome
    if dados.autorizacao_responsavel_id:
        resp = db.query(Responsavel).filter(
            Responsavel.id == dados.autorizacao_responsavel_id,
            Responsavel.paciente_id == paciente_id
        ).first()
        if not resp:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="O responsável informado para autorização do CID não pertence ao cadastro do paciente."
            )
        if not resp_nome:
            resp_nome = resp.nome_completo

    agora_br = get_brasilia_now().replace(tzinfo=None)
    novo_parecer = ParecerConclusivo(
        paciente_id=paciente_id,
        usuario_id=current_user.id,
        estado="Rascunho",
        data_criacao=agora_br,
        data_atualizacao=agora_br,
        escola=dados.escola,
        serie=dados.serie,
        finalidade=dados.finalidade,
        historico_desenvolvimento=dados.historico_desenvolvimento,
        exame_estado_mental=dados.exame_estado_mental,
        hipotese_diagnostica=dados.hipotese_diagnostica,
        conduta_recomendacoes=dados.conduta_recomendacoes,
        cid_classificacao=dados.cid_classificacao,
        cid_codigo=dados.cid_codigo,
        autorizacao_responsavel_id=dados.autorizacao_responsavel_id,
        autorizacao_responsavel_nome=resp_nome,
        autorizacao_data=dados.autorizacao_data,
        autorizacao_forma=dados.autorizacao_forma,
    )
    db.add(novo_parecer)
    db.commit()
    db.refresh(novo_parecer)

    resp_detail = ParecerDetailResponse.model_validate(novo_parecer)
    resp_detail.doutora_nome = current_user.nome
    return resp_detail


@router.get(
    "/pacientes/{paciente_id}/pareceres/{parecer_id}",
    response_model=ParecerDetailResponse,
    summary="Consultar parecer conclusivo específico (Restrito à Doutora)"
)
def get_parecer_detalhe(
    paciente_id: uuid.UUID,
    parecer_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    parecer = db.query(ParecerConclusivo).filter(
        ParecerConclusivo.id == parecer_id,
        ParecerConclusivo.paciente_id == paciente_id
    ).first()
    if not parecer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parecer não encontrado para este paciente."
        )

    resp_detail = ParecerDetailResponse.model_validate(parecer)
    resp_detail.doutora_nome = parecer.usuario.nome if parecer.usuario else None
    return resp_detail


@router.put(
    "/pacientes/{paciente_id}/pareceres/{parecer_id}",
    response_model=ParecerDetailResponse,
    summary="Editar rascunho de parecer conclusivo (Restrito à Doutora)"
)
def update_parecer_rascunho(
    paciente_id: uuid.UUID,
    parecer_id: uuid.UUID,
    dados: ParecerInput,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    parecer = db.query(ParecerConclusivo).filter(
        ParecerConclusivo.id == parecer_id,
        ParecerConclusivo.paciente_id == paciente_id
    ).first()
    if not parecer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parecer não encontrado para este paciente."
        )

    if parecer.estado != "Rascunho":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pareceres emitidos são imutáveis e não podem ser editados."
        )

    resp_nome = dados.autorizacao_responsavel_nome
    if dados.autorizacao_responsavel_id:
        resp = db.query(Responsavel).filter(
            Responsavel.id == dados.autorizacao_responsavel_id,
            Responsavel.paciente_id == paciente_id
        ).first()
        if not resp:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="O responsável informado para autorização do CID não pertence ao cadastro do paciente."
            )
        if not resp_nome:
            resp_nome = resp.nome_completo

    parecer.escola = dados.escola
    parecer.serie = dados.serie
    parecer.finalidade = dados.finalidade
    parecer.historico_desenvolvimento = dados.historico_desenvolvimento
    parecer.exame_estado_mental = dados.exame_estado_mental
    parecer.hipotese_diagnostica = dados.hipotese_diagnostica
    parecer.conduta_recomendacoes = dados.conduta_recomendacoes
    parecer.cid_classificacao = dados.cid_classificacao
    parecer.cid_codigo = dados.cid_codigo
    parecer.autorizacao_responsavel_id = dados.autorizacao_responsavel_id
    parecer.autorizacao_responsavel_nome = resp_nome
    parecer.autorizacao_data = dados.autorizacao_data
    parecer.autorizacao_forma = dados.autorizacao_forma
    parecer.data_atualizacao = get_brasilia_now().replace(tzinfo=None)

    db.commit()
    db.refresh(parecer)

    resp_detail = ParecerDetailResponse.model_validate(parecer)
    resp_detail.doutora_nome = parecer.usuario.nome if parecer.usuario else None
    return resp_detail


@router.post(
    "/pacientes/{paciente_id}/pareceres/{parecer_id}/emitir",
    response_model=ParecerDetailResponse,
    summary="Emissão transacional e imutável do parecer conclusivo (Restrito à Doutora)"
)
def emitir_parecer(
    paciente_id: uuid.UUID,
    parecer_id: uuid.UUID,
    dados: ParecerEmitirInput,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    parecer = db.query(ParecerConclusivo).filter(
        ParecerConclusivo.id == parecer_id,
        ParecerConclusivo.paciente_id == paciente_id
    ).first()
    if not parecer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parecer não encontrado para este paciente."
        )

    if parecer.estado == "Emitido":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Parecer já foi emitido anteriormente e não pode ser reemitido."
        )

    # Atualizar campos clínicos opcionais enviados na emissão, se houver
    for attr in [
        "escola", "serie", "finalidade", "historico_desenvolvimento",
        "exame_estado_mental", "hipotese_diagnostica", "conduta_recomendacoes",
        "cid_classificacao", "cid_codigo", "autorizacao_responsavel_id",
        "autorizacao_responsavel_nome", "autorizacao_data", "autorizacao_forma"
    ]:
        val = getattr(dados, attr)
        if val is not None:
            setattr(parecer, attr, val)

    # 1. Conferência de identificação do paciente
    if not paciente.nome_completo or not paciente.data_nascimento:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Emissão impedida: o cadastro do paciente deve possuir nome completo e data de nascimento."
        )

    if not paciente.responsaveis or len(paciente.responsaveis) == 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Emissão impedida: o cadastro do paciente deve possuir ao menos um responsável registrado."
        )

    # 2. Conferência de campos essenciais do documento
    # Conforme as boas práticas clínicas, são estritamente obrigatórios a finalidade do parecer
    # e a hipótese diagnóstica / conclusão clínica. Os campos escolares e descritivos secundários são opcionais.
    faltantes = []
    if not parecer.finalidade or not parecer.finalidade.strip():
        faltantes.append("finalidade")
    if not parecer.hipotese_diagnostica or not parecer.hipotese_diagnostica.strip():
        faltantes.append("hipótese diagnóstica")

    if faltantes:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Emissão impedida: os seguintes campos são obrigatórios: {', '.join(faltantes)}."
        )

    # 3. Conferência de autorização do CID quando informado
    if parecer.cid_codigo:
        if not parecer.cid_classificacao:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Emissão impedida: a classificação CID ('CID-10' ou 'CID-11') é obrigatória quando o código CID for informado."
            )
        # Conferir vínculo do responsável
        if parecer.autorizacao_responsavel_id:
            resp_ids = [r.id for r in paciente.responsaveis]
            if parecer.autorizacao_responsavel_id not in resp_ids:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Emissão impedida: o responsável informado para autorização do CID não pertence aos responsáveis cadastrados do paciente."
                )
            if not parecer.autorizacao_responsavel_nome:
                resp_obj = next(r for r in paciente.responsaveis if r.id == parecer.autorizacao_responsavel_id)
                parecer.autorizacao_responsavel_nome = resp_obj.nome_completo
        elif not parecer.autorizacao_responsavel_nome:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Emissão impedida: é obrigatório registrar a identificação do responsável legal que autorizou o código CID."
            )
        if not parecer.autorizacao_data:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Emissão impedida: é obrigatório registrar a data da autorização expressa do CID."
            )
        if not parecer.autorizacao_forma:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Emissão impedida: é obrigatório registrar a forma de autorização expressa do CID."
            )

    # 4. Cálculo da idade na data da emissão (usando data e horário oficial de Brasília)
    agora_br = get_brasilia_now()
    agora = agora_br.replace(tzinfo=None)
    dt_emissao = agora.date()
    nasc = paciente.data_nascimento
    anos = dt_emissao.year - nasc.year - ((dt_emissao.month, dt_emissao.day) < (nasc.month, nasc.day))
    meses = (dt_emissao.month - nasc.month) % 12
    if dt_emissao.day < nasc.day:
        meses = (meses - 1) % 12
    idade_str = f"{anos} anos" if meses == 0 else f"{anos} anos e {meses} meses"

    # 5. Fotografia imutável dos dados na data de emissão
    fotografia = {
        "paciente": {
            "id": str(paciente.id),
            "nome_completo": paciente.nome_completo,
            "data_nascimento": paciente.data_nascimento.isoformat(),
            "idade_na_emissao": idade_str,
            "sexo": paciente.sexo,
            "responsaveis": [
                {
                    "id": str(r.id),
                    "nome_completo": r.nome_completo,
                    "cpf": r.cpf,
                    "contato": r.contato,
                    "parentesco": r.parentesco
                }
                for r in paciente.responsaveis
            ]
        },
        "documento": {
            "finalidade": parecer.finalidade,
            "escola": parecer.escola,
            "serie": parecer.serie,
            "historico_desenvolvimento": parecer.historico_desenvolvimento,
            "exame_estado_mental": parecer.exame_estado_mental,
            "hipotese_diagnostica": parecer.hipotese_diagnostica,
            "conduta_recomendacoes": parecer.conduta_recomendacoes,
            "cid_classificacao": parecer.cid_classificacao,
            "cid_codigo": parecer.cid_codigo,
            "autorizacao_responsavel_nome": parecer.autorizacao_responsavel_nome,
            "autorizacao_data": parecer.autorizacao_data.isoformat() if parecer.autorizacao_data else None,
            "autorizacao_forma": parecer.autorizacao_forma
        },
        "autenticacao": {
            "nome_profissional": dados.nome_profissional,
            "registro_profissional": dados.registro_profissional,
            "crm": dados.crm,
            "rqe": dados.rqe,
            "local_emissao": dados.local_emissao,
            "data_emissao": agora.isoformat()
        },
        "clinica": {
            "nome": settings.CLINICA_NOME,
            "endereco": settings.CLINICA_ENDERECO,
            "logotipo": settings.CLINICA_LOGOTIPO
        }
    }

    parecer.estado = "Emitido"
    parecer.data_emissao = agora
    parecer.usuario_id = current_user.id
    parecer.fotografia_emissao = fotografia
    parecer.data_atualizacao = agora

    db.commit()
    db.refresh(parecer)

    resp_detail = ParecerDetailResponse.model_validate(parecer)
    resp_detail.doutora_nome = current_user.nome
    return resp_detail


def _sanitizar_nome_arquivo(nome: str) -> str:
    nome_norm = unicodedata.normalize('NFKD', nome).encode('ASCII', 'ignore').decode('ASCII')
    nome_clean = re.sub(r'[^a-zA-Z0-9_-]', '_', nome_norm).strip('_').lower()
    return nome_clean or "paciente"


@router.get(
    "/pacientes/{paciente_id}/pareceres/{parecer_id}/pdf",
    summary="Download autenticado do PDF do parecer emitido (Restrito à Doutora)"
)
def download_parecer_pdf(
    paciente_id: uuid.UUID,
    parecer_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(["Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    parecer = db.query(ParecerConclusivo).filter(
        ParecerConclusivo.id == parecer_id,
        ParecerConclusivo.paciente_id == paciente_id
    ).first()
    if not parecer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parecer não encontrado para este paciente."
        )

    if parecer.estado != "Emitido":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O download do PDF está disponível apenas para pareceres com estado Emitido."
        )

    # Obter dados para geração do PDF: prioriza fotografia_emissao
    if parecer.fotografia_emissao:
        dados_pdf = parecer.fotografia_emissao
    else:
        # Fallback para pareceres legados emitidos antes da fotografia
        dt_emissao = parecer.data_emissao.date() if parecer.data_emissao else get_brasilia_now().date()
        anos = dt_emissao.year - paciente.data_nascimento.year - (
            (dt_emissao.month, dt_emissao.day) < (paciente.data_nascimento.month, paciente.data_nascimento.day)
        )
        dados_pdf = {
            "paciente": {
                "id": str(paciente.id),
                "nome_completo": paciente.nome_completo,
                "data_nascimento": paciente.data_nascimento.isoformat(),
                "idade_na_emissao": f"{anos} anos",
                "sexo": paciente.sexo,
                "responsaveis": [
                    {
                        "nome_completo": r.nome_completo,
                        "parentesco": r.parentesco,
                        "contato": r.contato,
                        "cpf": r.cpf
                    }
                    for r in paciente.responsaveis
                ]
            },
            "documento": {
                "corpo_texto": parecer.corpo_texto,
                "finalidade": parecer.finalidade or "Parecer Conclusivo Fonoaudiológico",
                "escola": parecer.escola,
                "serie": parecer.serie,
                "historico_desenvolvimento": parecer.historico_desenvolvimento,
                "exame_estado_mental": parecer.exame_estado_mental,
                "hipotese_diagnostica": parecer.hipotese_diagnostica,
                "conduta_recomendacoes": parecer.conduta_recomendacoes,
                "cid_classificacao": parecer.cid_classificacao,
                "cid_codigo": parecer.cid_codigo,
            },
            "autenticacao": {
                "nome_profissional": parecer.usuario.nome if parecer.usuario else current_user.nome,
                "registro_profissional": "CRFa",
                "local_emissao": "São Paulo - SP",
                "data_emissao": (parecer.data_emissao or get_brasilia_now().replace(tzinfo=None)).isoformat()
            },
            "clinica": {
                "nome": settings.CLINICA_NOME,
                "endereco": settings.CLINICA_ENDERECO,
                "logotipo": settings.CLINICA_LOGOTIPO
            }
        }

    pdf_bytes = gerar_pdf_parecer(dados_pdf)
    partes = [p for p in paciente.nome_completo.strip().split() if p]
    primeiro_nome = partes[0] if partes else "paciente"
    ultimo_sobrenome = partes[-1] if len(partes) > 1 else ""
    nome_sobrenome = f"{primeiro_nome}_{ultimo_sobrenome}" if ultimo_sobrenome else primeiro_nome
    safe_name = _sanitizar_nome_arquivo(nome_sobrenome)
    filename = f"{safe_name}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-cache, no-store, must-revalidate, private",
            "Pragma": "no-cache",
            "Expires": "0"
        }
    )


