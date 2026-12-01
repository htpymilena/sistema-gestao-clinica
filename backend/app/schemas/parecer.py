import uuid
from datetime import datetime, date
from typing import Optional, Literal, Dict, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


CidClassificacao = Literal["CID-10", "CID-11"]


class ParecerInput(BaseModel):
    """Esquema de entrada para criação ou atualização de rascunho de parecer conclusivo."""
    escola: Optional[str] = Field(None, description="Nome da escola do paciente")
    serie: Optional[str] = Field(None, description="Série ou ano escolar")
    tipo_finalidade: Optional[str] = Field(
        None,
        max_length=80,
        description="Categoria da finalidade (ex: Avaliação Escolar, Encaminhamento Especializado, Encaminhamento para UBS/APS, Contrarreferência para UBS/APS)"
    )
    unidade_saude_referencia: Optional[str] = Field(
        None,
        max_length=255,
        description="Unidade de saúde de origem ou destino (ex: UBS Vila Mariana)"
    )
    finalidade: Optional[str] = Field(None, description="Finalidade do documento (ex: escolar, neuropediatra, contrarreferência UBS/APS)")
    historico_desenvolvimento: Optional[str] = Field(None, description="História clínica e do desenvolvimento")
    exame_estado_mental: Optional[str] = Field(None, description="Exame do estado mental infantil")
    hipotese_diagnostica: Optional[str] = Field(None, description="Hipótese clínica descritiva")
    conduta_recomendacoes: Optional[str] = Field(None, description="Conduta, intervenções e orientações")
    cid_classificacao: Optional[CidClassificacao] = Field(None, description="Classificação: CID-10 ou CID-11")
    cid_codigo: Optional[str] = Field(None, description="Código CID")
    autorizacao_responsavel_id: Optional[uuid.UUID] = Field(None, description="UUID do responsável cadastrado que autorizou")
    autorizacao_responsavel_nome: Optional[str] = Field(None, description="Nome do responsável no momento da autorização")
    autorizacao_data: Optional[date] = Field(None, description="Data da autorização expressa")
    autorizacao_forma: Optional[str] = Field(None, description="Forma de autorização (ex: presencial, termo assinado)")

    @field_validator(
        "escola",
        "serie",
        "tipo_finalidade",
        "unidade_saude_referencia",
        "finalidade",
        "historico_desenvolvimento",
        "exame_estado_mental",
        "hipotese_diagnostica",
        "conduta_recomendacoes",
        "cid_codigo",
        "autorizacao_responsavel_nome",
        "autorizacao_forma",
        mode="before"
    )
    @classmethod
    def validate_not_whitespace_only(cls, v: Any) -> Any:
        if v is not None and isinstance(v, str):
            stripped = v.strip()
            if not stripped:
                raise ValueError("O campo não pode conter apenas espaços em branco.")
            return stripped
        return v

    @model_validator(mode="after")
    def validate_cid_e_autorizacao(self) -> "ParecerInput":
        if self.cid_codigo:
            if not self.cid_classificacao:
                raise ValueError("A classificação do CID ('CID-10' ou 'CID-11') é obrigatória quando o código CID for informado.")
            if not (self.autorizacao_responsavel_id or self.autorizacao_responsavel_nome):
                raise ValueError("A inclusão de código CID requer a identificação do responsável legal que concedeu a autorização expressa.")
            if not self.autorizacao_data:
                raise ValueError("A inclusão de código CID requer a data da autorização expressa.")
            if not self.autorizacao_forma:
                raise ValueError("A inclusão de código CID requer a referência da forma de autorização expressa.")
        elif self.cid_classificacao and not self.cid_codigo:
            raise ValueError("Classificação CID informada sem o código correspondente.")
        return self


class ParecerEmitirInput(BaseModel):
    """Dados de autenticação profissional e identificação necessários para a emissão do parecer."""
    nome_profissional: str = Field(..., description="Nome da profissional que emite o parecer")
    registro_profissional: str = Field(..., description="Conselho ou registro profissional (ex: CRFa 2-12345)")
    crm: Optional[str] = Field(None, description="CRM (condicional, aplicável apenas a médicos)")
    rqe: Optional[str] = Field(None, description="RQE (condicional, Registro de Qualificação de Especialista)")
    local_emissao: str = Field(default="São Paulo - SP", description="Cidade/UF da emissão do parecer")

    # Campos opcionais para atualização final imediata antes da emissão
    escola: Optional[str] = None
    serie: Optional[str] = None
    tipo_finalidade: Optional[str] = Field(None, max_length=80)
    unidade_saude_referencia: Optional[str] = Field(None, max_length=255)
    finalidade: Optional[str] = None
    historico_desenvolvimento: Optional[str] = None
    exame_estado_mental: Optional[str] = None
    hipotese_diagnostica: Optional[str] = None
    conduta_recomendacoes: Optional[str] = None
    cid_classificacao: Optional[CidClassificacao] = None
    cid_codigo: Optional[str] = None
    autorizacao_responsavel_id: Optional[uuid.UUID] = None
    autorizacao_responsavel_nome: Optional[str] = None
    autorizacao_data: Optional[date] = None
    autorizacao_forma: Optional[str] = None

    @field_validator("nome_profissional", "registro_profissional", "local_emissao", mode="before")
    @classmethod
    def validate_mandatory_strings(cls, v: Any) -> str:
        if not v or not isinstance(v, str) or not v.strip():
            raise ValueError("O campo profissional obrigatório não pode ser vazio ou conter apenas espaços.")
        return v.strip()

    @field_validator("crm", "rqe", "escola", "serie", "tipo_finalidade", "unidade_saude_referencia",
                     "finalidade", "historico_desenvolvimento",
                     "exame_estado_mental", "hipotese_diagnostica", "conduta_recomendacoes",
                     "cid_codigo", "autorizacao_responsavel_nome", "autorizacao_forma", mode="before")
    @classmethod
    def validate_optional_strings(cls, v: Any) -> Any:
        if v is not None and isinstance(v, str):
            stripped = v.strip()
            if not stripped:
                raise ValueError("O campo não pode conter apenas espaços em branco.")
            return stripped
        return v

    @model_validator(mode="after")
    def validate_cid_e_autorizacao(self) -> "ParecerEmitirInput":
        if self.cid_codigo:
            if not self.cid_classificacao:
                raise ValueError("A classificação do CID ('CID-10' ou 'CID-11') é obrigatória quando o código CID for informado.")
            if not (self.autorizacao_responsavel_id or self.autorizacao_responsavel_nome):
                raise ValueError("A inclusão de código CID requer a identificação do responsável legal que concedeu a autorização expressa.")
            if not self.autorizacao_data:
                raise ValueError("A inclusão de código CID requer a data da autorização expressa.")
            if not self.autorizacao_forma:
                raise ValueError("A inclusão de código CID requer a referência da forma de autorização expressa.")
        elif self.cid_classificacao and not self.cid_codigo:
            raise ValueError("Classificação CID informada sem o código correspondente.")
        return self


class ParecerListItemResponse(BaseModel):
    """Resumo de um parecer conclusivo para listagem associada ao paciente."""
    id: uuid.UUID
    paciente_id: uuid.UUID
    usuario_id: Optional[uuid.UUID] = None
    doutora_nome: Optional[str] = None
    estado: str  # "Rascunho" ou "Emitido"
    tipo_finalidade: Optional[str] = None
    unidade_saude_referencia: Optional[str] = None
    finalidade: Optional[str] = None
    data_emissao: Optional[datetime] = None
    data_criacao: datetime
    data_atualizacao: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ParecerDetailResponse(BaseModel):
    """Dados completos do parecer conclusivo, tanto rascunho quanto emitido ou legado."""
    id: uuid.UUID
    paciente_id: uuid.UUID
    usuario_id: Optional[uuid.UUID] = None
    doutora_nome: Optional[str] = None
    estado: str  # "Rascunho" ou "Emitido"
    data_emissao: Optional[datetime] = None
    escola: Optional[str] = None
    serie: Optional[str] = None
    tipo_finalidade: Optional[str] = None
    unidade_saude_referencia: Optional[str] = None
    finalidade: Optional[str] = None
    historico_desenvolvimento: Optional[str] = None
    exame_estado_mental: Optional[str] = None
    hipotese_diagnostica: Optional[str] = None
    conduta_recomendacoes: Optional[str] = None
    cid_classificacao: Optional[str] = None
    cid_codigo: Optional[str] = None
    autorizacao_responsavel_id: Optional[uuid.UUID] = None
    autorizacao_responsavel_nome: Optional[str] = None
    autorizacao_data: Optional[date] = None
    autorizacao_forma: Optional[str] = None
    fotografia_emissao: Optional[Dict[str, Any]] = None
    corpo_texto: Optional[str] = None  # Preservado para registros legados
    data_criacao: datetime
    data_atualizacao: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
