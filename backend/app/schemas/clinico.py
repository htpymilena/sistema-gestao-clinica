import uuid
from datetime import datetime, date
from typing import Optional, List, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

TipoEvolucao = Literal["Avaliativa", "Interventiva"]


class AnamneseInput(BaseModel):
    """Esquema de entrada para criação ou atualização da Anamnese clínica."""
    escolaridade: Optional[str] = None
    tipo_parto: Optional[str] = None
    intercorrencias: Optional[str] = None
    seletividade_alimentar: Optional[str] = None
    dificuldade_rotina: Optional[str] = None
    sensibilidade_etiquetas: Optional[str] = None
    historico_familiar: Optional[str] = None
    adesao_regras: Optional[str] = None
    idade_gestacional: Optional[int] = Field(None, ge=20, le=45, description="Idade gestacional ao nascer em semanas (SINASC)")
    peso_nascer: Optional[int] = Field(None, ge=200, le=8000, description="Peso ao nascer em gramas (SINASC)")
    apgar_1min: Optional[int] = Field(None, ge=0, le=10, description="Índice de Apgar no 1º minuto (0 a 10)")
    apgar_5min: Optional[int] = Field(None, ge=0, le=10, description="Índice de Apgar no 5º minuto (0 a 10)")
    rede_apoio_familiar: Optional[str] = Field(None, description="Rede de apoio familiar e cuidadores (DSS)")
    acesso_servicos_saude: Optional[str] = Field(None, description="Condições de acesso aos serviços de saúde (DSS)")
    ubs_referencia: Optional[str] = Field(None, max_length=255, description="UBS/APS de referência do paciente (DSS)")
    observacao: Optional[str] = None


class AnamneseResponse(BaseModel):
    """Resposta com dados completos da anamnese clínica."""
    id: uuid.UUID
    paciente_id: uuid.UUID
    escolaridade: Optional[str] = None
    tipo_parto: Optional[str] = None
    intercorrencias: Optional[str] = None
    seletividade_alimentar: Optional[str] = None
    dificuldade_rotina: Optional[str] = None
    sensibilidade_etiquetas: Optional[str] = None
    historico_familiar: Optional[str] = None
    adesao_regras: Optional[str] = None
    idade_gestacional: Optional[int] = None
    peso_nascer: Optional[int] = None
    apgar_1min: Optional[int] = None
    apgar_5min: Optional[int] = None
    rede_apoio_familiar: Optional[str] = None
    acesso_servicos_saude: Optional[str] = None
    ubs_referencia: Optional[str] = None
    observacao: Optional[str] = None
    data_registro: datetime
    data_ultima_atualizacao: datetime

    model_config = ConfigDict(from_attributes=True)


class AnotacaoSessaoCreate(BaseModel):
    """Registro de evolução clínica vinculado a uma sessão realizada."""
    tipo: TipoEvolucao = Field(..., description="Tipo da evolução clínica: 'Avaliativa' ou 'Interventiva'")
    texto_livre: str = Field(..., description="Texto livre da evolução clínica")

    @field_validator("texto_livre")
    @classmethod
    def validate_texto_livre(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("O texto da evolução clínica não pode ser vazio ou conter apenas espaços.")
        return v.strip()


class AnotacaoSessaoResponse(BaseModel):
    """Resposta contendo os dados da anotação/evolução clínica."""
    id: uuid.UUID
    sessao_id: uuid.UUID
    tipo: Optional[str] = None  # Pode ser nulo para anotações legadas (exibido como 'Não informado')
    texto_livre: str
    data_registro: datetime

    model_config = ConfigDict(from_attributes=True)


class SessaoProntuarioResponse(BaseModel):
    """Resumo de uma sessão para listagem no prontuário clínico."""
    id: uuid.UUID
    paciente_id: uuid.UUID
    usuario_id: uuid.UUID
    doutora_nome: Optional[str] = None
    data_hora_inicio: datetime
    data_hora_fim: datetime
    status: str
    evolucao: Optional[AnotacaoSessaoResponse] = None

    model_config = ConfigDict(from_attributes=True)


class ProntuarioPacienteResponse(BaseModel):
    """Recurso agregado do prontuário clínico com dados básicos, anamnese e sessões com evoluções."""
    paciente_id: uuid.UUID
    nome: str
    data_nascimento: date
    sexo: Optional[str] = None
    cpf: Optional[str] = None
    cns: Optional[str] = None
    status: bool
    anamnese: Optional[AnamneseResponse] = None
    sessoes: List[SessaoProntuarioResponse] = []

    model_config = ConfigDict(from_attributes=True)
