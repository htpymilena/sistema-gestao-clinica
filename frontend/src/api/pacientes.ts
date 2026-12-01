import { apiRequest } from './client';

export type StatusFilter = 'ativos' | 'inativos' | 'todos';

export interface EnderecoData {
  id?: string;
  titulo_local?: string;
  cep: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
  status?: boolean;
}

export interface ResponsavelData {
  id?: string;
  nome_completo: string;
  cpf: string;
  contato: string;
  parentesco: string;
  status?: boolean;
}

export interface PacienteListItem {
  id: string;
  nome_completo: string;
  data_nascimento: string;
  sexo: string;
  cpf?: string | null;
  cns?: string | null;
  status: boolean;
  data_cadastro: string;
  responsavel_principal?: string | null;
  contato_principal?: string | null;
  proxima_sessao?: string | null;
}

export interface PacienteDetail {
  id: string;
  nome_completo: string;
  data_nascimento: string;
  sexo: string;
  cpf?: string | null;
  cns?: string | null;
  status: boolean;
  data_cadastro: string;
  enderecos: EnderecoData[];
  responsaveis: ResponsavelData[];
  proxima_sessao?: string | null;
}

export interface PacienteCreatePayload {
  nome_completo: string;
  data_nascimento: string;
  sexo: string;
  cpf?: string | null;
  cns?: string | null;
  endereco?: EnderecoData;
  enderecos?: EnderecoData[];
  responsaveis: ResponsavelData[];
}

export interface PacienteUpdatePayload {
  nome_completo?: string;
  data_nascimento?: string;
  sexo?: string;
  cpf?: string | null;
  cns?: string | null;
  enderecos?: EnderecoData[];
  responsaveis?: ResponsavelData[];
}

export async function fetchPacientesList(
  statusFilter: StatusFilter = 'ativos',
  busca?: string
): Promise<PacienteListItem[]> {
  const params = new URLSearchParams();
  if (statusFilter) params.append('status_filter', statusFilter);
  if (busca && busca.trim()) params.append('busca', busca.trim());

  return apiRequest<PacienteListItem[]>(`/pacientes?${params.toString()}`);
}

export async function getPacienteDetail(id: string): Promise<PacienteDetail> {
  return apiRequest<PacienteDetail>(`/pacientes/${id}`);
}

export async function createPaciente(payload: PacienteCreatePayload): Promise<PacienteDetail> {
  return apiRequest<PacienteDetail>('/pacientes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updatePaciente(
  id: string,
  payload: PacienteUpdatePayload
): Promise<PacienteDetail> {
  return apiRequest<PacienteDetail>(`/pacientes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function inativarPaciente(
  id: string
): Promise<{ message: string; id: string; status: boolean }> {
  return apiRequest<{ message: string; id: string; status: boolean }>(`/pacientes/${id}/inativar`, {
    method: 'PATCH',
  });
}

export async function reativarPaciente(
  id: string
): Promise<{ message: string; id: string; status: boolean }> {
  return apiRequest<{ message: string; id: string; status: boolean }>(`/pacientes/${id}/reativar`, {
    method: 'PATCH',
  });
}
