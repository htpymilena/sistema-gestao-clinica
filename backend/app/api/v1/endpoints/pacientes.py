import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.api.deps import require_role
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.models.endereco import Endereco
from app.models.responsavel import Responsavel
from app.models.sessao import Sessao
from app.schemas.paciente import (
    PacienteCreate,
    PacienteUpdate,
    PacienteListItemResponse,
    PacienteDetailResponse,
    EnderecoResponse,
    ResponsavelResponse,
)

router = APIRouter()


@router.post(
    "",
    response_model=PacienteDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra um novo paciente com endereço e responsáveis legais"
)
def create_paciente(
    paciente_in: PacienteCreate,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    """
    Cria um novo paciente em transação atômica juntamente com seu(s) endereço(s)
    e responsável(is) legal(is).
    """
    enderecos_data = paciente_in.get_enderecos_list()
    if not enderecos_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="É obrigatório informar ao menos um endereço."
        )

    if not paciente_in.responsaveis:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="É obrigatório informar ao menos um responsável legal."
        )

    # 1. Cria o registro do paciente
    novo_paciente = Paciente(
        nome_completo=paciente_in.nome_completo,
        data_nascimento=paciente_in.data_nascimento,
        sexo=paciente_in.sexo,
        cpf=paciente_in.cpf,
        cns=paciente_in.cns,
        status=True,
    )
    db.add(novo_paciente)
    db.flush()  # Gera o UUID do paciente

    # 2. Cria os endereços vinculados
    for end_in in enderecos_data:
        novo_endereco = Endereco(
            paciente_id=novo_paciente.id,
            titulo_local=end_in.titulo_local or "Residência",
            cep=end_in.cep,
            logradouro=end_in.logradouro,
            numero=end_in.numero,
            bairro=end_in.bairro,
            cidade=end_in.cidade,
            estado=end_in.estado,
            status=True,
        )
        db.add(novo_endereco)

    # 3. Cria os responsáveis vinculados
    for resp_in in paciente_in.responsaveis:
        novo_responsavel = Responsavel(
            paciente_id=novo_paciente.id,
            nome_completo=resp_in.nome_completo,
            cpf=resp_in.cpf,
            contato=resp_in.contato,
            parentesco=resp_in.parentesco,
            status=True,
        )
        db.add(novo_responsavel)

    db.commit()
    db.refresh(novo_paciente)

    return novo_paciente


@router.get(
    "",
    response_model=List[PacienteListItemResponse],
    summary="Lista pacientes com filtros de situação, busca textual e indicação da próxima sessão"
)
def list_pacientes(
    busca: Optional[str] = Query(None, description="Busca textual por nome do paciente"),
    status_filter: Optional[str] = Query("ativos", description="Filtro de situação: 'ativos', 'inativos' ou 'todos'"),
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    query = db.query(Paciente)

    # Filtro de situação
    if status_filter == "ativos":
        query = query.filter(Paciente.status == True)
    elif status_filter == "inativos":
        query = query.filter(Paciente.status == False)
    # se for "todos", não filtra pelo status

    if busca:
        query = query.filter(Paciente.nome_completo.ilike(f"%{busca.strip()}%"))

    pacientes = query.order_by(Paciente.nome_completo.asc()).all()

    if not pacientes:
        return []

    # Busca otimizada das próximas sessões ativas agendadas para os pacientes listados
    paciente_ids = [p.id for p in pacientes]
    agora = datetime.utcnow()

    proximas_sessoes_query = (
        db.query(Sessao.paciente_id, func.min(Sessao.data_hora_inicio).label("proxima"))
        .filter(
            Sessao.paciente_id.in_(paciente_ids),
            Sessao.status == "Agendada",
            Sessao.data_hora_inicio >= agora
        )
        .group_by(Sessao.paciente_id)
        .all()
    )
    proxima_sessao_map = {p_id: prox for p_id, prox in proximas_sessoes_query}

    resultado = []
    for pac in pacientes:
        resp_principal = None
        contato_principal = None
        if pac.responsaveis:
            resp = pac.responsaveis[0]
            resp_principal = f"{resp.nome_completo} ({resp.parentesco})"
            contato_principal = resp.contato

        resultado.append(
            PacienteListItemResponse(
                id=pac.id,
                nome_completo=pac.nome_completo,
                data_nascimento=pac.data_nascimento,
                sexo=pac.sexo,
                cpf=pac.cpf,
                cns=pac.cns,
                status=pac.status,
                data_cadastro=pac.data_cadastro or pac.data_criacao,
                responsavel_principal=resp_principal,
                contato_principal=contato_principal,
                proxima_sessao=proxima_sessao_map.get(pac.id)
            )
        )

    return resultado


@router.get(
    "/{paciente_id}",
    response_model=PacienteDetailResponse,
    summary="Obtém os detalhes completos de um paciente, incluindo endereços e responsáveis"
)
def get_paciente(
    paciente_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    # Próxima sessão
    agora = datetime.utcnow()
    proxima_sessao = (
        db.query(Sessao.data_hora_inicio)
        .filter(
            Sessao.paciente_id == paciente.id,
            Sessao.status == "Agendada",
            Sessao.data_hora_inicio >= agora
        )
        .order_by(Sessao.data_hora_inicio.asc())
        .first()
    )

    response_data = PacienteDetailResponse(
        id=paciente.id,
        nome_completo=paciente.nome_completo,
        data_nascimento=paciente.data_nascimento,
        sexo=paciente.sexo,
        cpf=paciente.cpf,
        cns=paciente.cns,
        status=paciente.status,
        data_cadastro=paciente.data_cadastro or paciente.data_criacao,
        enderecos=[EnderecoResponse.model_validate(e) for e in paciente.enderecos],
        responsaveis=[ResponsavelResponse.model_validate(r) for r in paciente.responsaveis],
        proxima_sessao=proxima_sessao[0] if proxima_sessao else None
    )

    return response_data


@router.put(
    "/{paciente_id}",
    response_model=PacienteDetailResponse,
    summary="Atualiza dados do paciente, endereços e responsáveis"
)
def update_paciente(
    paciente_id: uuid.UUID,
    paciente_update: PacienteUpdate,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    if paciente_update.nome_completo is not None:
        paciente.nome_completo = paciente_update.nome_completo
    if paciente_update.data_nascimento is not None:
        paciente.data_nascimento = paciente_update.data_nascimento
    if paciente_update.sexo is not None:
        paciente.sexo = paciente_update.sexo
    if "cpf" in paciente_update.model_fields_set:
        paciente.cpf = paciente_update.cpf
    if "cns" in paciente_update.model_fields_set:
        paciente.cns = paciente_update.cns

    # Atualização de endereços
    if paciente_update.enderecos is not None:
        if len(paciente_update.enderecos) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="É obrigatório manter ao menos um endereço para o paciente."
            )
        # Substitui/atualiza endereços
        for end_existente in list(paciente.enderecos):
            db.delete(end_existente)
        db.flush()

        for end_in in paciente_update.enderecos:
            novo_endereco = Endereco(
                paciente_id=paciente.id,
                titulo_local=end_in.titulo_local or "Residência",
                cep=end_in.cep or "00000-000",
                logradouro=end_in.logradouro or "",
                numero=end_in.numero or "",
                bairro=end_in.bairro or "",
                cidade=end_in.cidade or "",
                estado=end_in.estado or "",
                status=True,
            )
            db.add(novo_endereco)

    # Atualização de responsáveis
    if paciente_update.responsaveis is not None:
        if len(paciente_update.responsaveis) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="É obrigatório manter ao menos um responsável legal."
            )
        for resp_existente in list(paciente.responsaveis):
            db.delete(resp_existente)
        db.flush()

        for resp_in in paciente_update.responsaveis:
            novo_resp = Responsavel(
                paciente_id=paciente.id,
                nome_completo=resp_in.nome_completo or "",
                cpf=resp_in.cpf or "",
                contato=resp_in.contato or "",
                parentesco=resp_in.parentesco or "",
                status=True,
            )
            db.add(novo_resp)

    db.commit()
    db.refresh(paciente)

    return get_paciente(paciente_id=paciente.id, db=db, _=_)


@router.patch(
    "/{paciente_id}/inativar",
    summary="Inativação lógica (soft delete) do paciente"
)
def inativar_paciente(
    paciente_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    paciente.status = False
    db.commit()
    return {"message": "Paciente inativado com sucesso.", "id": str(paciente.id), "status": False}


@router.patch(
    "/{paciente_id}/reativar",
    summary="Reativação lógica de paciente inativo"
)
def reativar_paciente(
    paciente_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_role(["Secretária", "Doutora"]))
):
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paciente não encontrado."
        )

    paciente.status = True
    db.commit()
    return {"message": "Paciente reativado com sucesso.", "id": str(paciente.id), "status": True}
