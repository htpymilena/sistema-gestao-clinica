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
    status: bool
    anamnese: Optional[AnamneseResponse] = None
    sessoes: List[SessaoProntuarioResponse] = []

    model_config = ConfigDict(from_attributes=True)
