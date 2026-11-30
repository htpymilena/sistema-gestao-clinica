import { apiRequest } from './client';

export type StatusSessao = 'Agendada' | 'Realizada' | 'Falta' | 'Cancelada';

export interface Sessao {
  id: string;
  paciente_id: string;
  paciente_nome?: string;
  usuario_id: string;
  doutora_nome?: string;
  data_hora_inicio: string;
  data_hora_fim: string;
  status: StatusSessao;
  tipo_sessao?: 'Avaliativa' | 'Interventiva';
  data_criacao: string;
  tem_anotacao?: boolean;
  anotacao_id?: string;
}

export interface Bloqueio {
  id: string;
  usuario_id: string;
  doutora_nome?: string;
  criado_por_id?: string;
  criador_nome?: string;
  data_hora_inicio: string;
  data_hora_fim: string;
  motivo?: string;
  status: boolean;
  data_criacao: string;
}

export interface AgendaResponse {
  sessoes: Sessao[];
  bloqueios: Bloqueio[];
}

export interface SessaoCreateData {
  paciente_id: string;
  usuario_id: string;
  data_hora_inicio: string;
  data_hora_fim: string;
  tipo_sessao?: 'Avaliativa' | 'Interventiva';
}

export interface SessaoRescheduleData {
  data_hora_inicio: string;
  data_hora_fim: string;
  status?: StatusSessao;
}

export interface BloqueioCreateData {
  usuario_id: string;
  data_hora_inicio: string;
  data_hora_fim: string;
  motivo?: string;
}

export interface Doutora {
  id: string;
  nome: string;
  email: string;
  role: string;
  status: boolean;
}

export interface PacienteItem {
  id: string;
  nome_completo: string;
  data_nascimento: string;
  sexo: string;
  status: boolean;
}

export async function fetchAgenda(dataInicio: string, dataFim: string, usuarioId?: string): Promise<AgendaResponse> {
  let url = `/agenda?data_inicio=${encodeURIComponent(dataInicio)}&data_fim=${encodeURIComponent(dataFim)}`;
  if (usuarioId) {
    url += `&usuario_id=${encodeURIComponent(usuarioId)}`;
  }
  return apiRequest<AgendaResponse>(url);
}

export async function fetchDoutoras(): Promise<Doutora[]> {
  return apiRequest<Doutora[]>('/agenda/doutoras');
}

export async function fetchPacientes(busca?: string, statusFilter: string = 'ativos'): Promise<PacienteItem[]> {
  const params = new URLSearchParams();
  if (busca) params.append('busca', busca);
  if (statusFilter) params.append('status_filter', statusFilter);
  const qs = params.toString();
  return apiRequest<PacienteItem[]>(`/pacientes${qs ? `?${qs}` : ''}`);
}

export async function createSessao(dados: SessaoCreateData): Promise<Sessao> {
  return apiRequest<Sessao>('/sessoes', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export async function updateSessaoStatus(sessaoId: string, status: StatusSessao): Promise<Sessao> {
  return apiRequest<Sessao>(`/sessoes/${sessaoId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function rescheduleSessao(sessaoId: string, dados: SessaoRescheduleData): Promise<Sessao> {
  return apiRequest<Sessao>(`/sessoes/${sessaoId}/remarcar`, {
    method: 'PATCH',
    body: JSON.stringify(dados),
  });
}

export async function createBloqueio(dados: BloqueioCreateData): Promise<Bloqueio> {
  return apiRequest<Bloqueio>('/bloqueios', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export async function deleteBloqueio(bloqueioId: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/bloqueios/${bloqueioId}`, {
    method: 'DELETE',
  });
}
