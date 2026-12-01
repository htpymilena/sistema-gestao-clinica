import { apiRequest } from './client';

export type TipoEvolucao = 'Avaliativa' | 'Interventiva';

export interface AnamneseData {
  id?: string;
  paciente_id?: string;
  escolaridade?: string;
  tipo_parto?: string;
  intercorrencias?: string;
  seletividade_alimentar?: string;
  dificuldade_rotina?: string;
  sensibilidade_etiquetas?: string;
  historico_familiar?: string;
  adesao_regras?: string;
  idade_gestacional?: number | null;
  peso_nascer?: number | null;
  apgar_1min?: number | null;
  apgar_5min?: number | null;
  rede_apoio_familiar?: string | null;
  acesso_servicos_saude?: string | null;
  ubs_referencia?: string | null;
  observacao?: string;
  data_registro?: string;
  data_ultima_atualizacao?: string;
}

export interface AnotacaoSessao {
  id: string;
  sessao_id: string;
  tipo?: TipoEvolucao | string | null;
  texto_livre: string;
  data_registro: string;
}

export interface SessaoProntuario {
  id: string;
  paciente_id: string;
  usuario_id: string;
  doutora_nome?: string | null;
  data_hora_inicio: string;
  data_hora_fim: string;
  status: string;
  evolucao?: AnotacaoSessao | null;
}

export interface ProntuarioPaciente {
  paciente_id: string;
  nome: string;
  data_nascimento: string;
  sexo?: string | null;
  cpf?: string | null;
  cns?: string | null;
  status: boolean;
  anamnese?: AnamneseData | null;
  sessoes: SessaoProntuario[];
}

export interface AnotacaoSessaoCreatePayload {
  tipo: TipoEvolucao;
  texto_livre: string;
}

/**
 * Consulta o prontuário completo agregado do paciente (Restrito à Doutora).
 */
export async function getProntuario(pacienteId: string): Promise<ProntuarioPaciente> {
  return apiRequest<ProntuarioPaciente>(`/clinico/prontuario/${encodeURIComponent(pacienteId)}`);
}

/**
 * Cria ou atualiza idempotentemente a anamnese única do paciente (Restrito à Doutora).
 */
export async function saveAnamnese(
  pacienteId: string,
  payload: Partial<AnamneseData>
): Promise<AnamneseData> {
  return apiRequest<AnamneseData>(`/clinico/anamnese/${encodeURIComponent(pacienteId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/**
 * Registra a evolução clínica única para uma sessão realizada (Restrito à Doutora).
 */
export async function createEvolucaoSessao(
  pacienteId: string,
  sessaoId: string,
  payload: AnotacaoSessaoCreatePayload
): Promise<AnotacaoSessao> {
  return apiRequest<AnotacaoSessao>(
    `/clinico/prontuario/${encodeURIComponent(pacienteId)}/sessoes/${encodeURIComponent(sessaoId)}/anotacao`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}
