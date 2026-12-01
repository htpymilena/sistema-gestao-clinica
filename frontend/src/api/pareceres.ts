import { apiRequest } from './client';

export interface ParecerListItem {
  id: string;
  paciente_id: string;
  usuario_id?: string | null;
  doutora_nome?: string | null;
  estado: 'Rascunho' | 'Emitido';
  tipo_finalidade?: string | null;
  unidade_saude_referencia?: string | null;
  finalidade?: string | null;
  data_emissao?: string | null;
  data_criacao: string;
  data_atualizacao?: string | null;
}

export interface ParecerDetail {
  id: string;
  paciente_id: string;
  usuario_id?: string | null;
  doutora_nome?: string | null;
  estado: 'Rascunho' | 'Emitido';
  data_emissao?: string | null;
  escola?: string | null;
  serie?: string | null;
  tipo_finalidade?: string | null;
  unidade_saude_referencia?: string | null;
  finalidade?: string | null;
  historico_desenvolvimento?: string | null;
  exame_estado_mental?: string | null;
  hipotese_diagnostica?: string | null;
  conduta_recomendacoes?: string | null;
  cid_classificacao?: 'CID-10' | 'CID-11' | null;
  cid_codigo?: string | null;
  autorizacao_responsavel_id?: string | null;
  autorizacao_responsavel_nome?: string | null;
  autorizacao_data?: string | null;
  autorizacao_forma?: string | null;
  fotografia_emissao?: Record<string, any> | null;
  corpo_texto?: string | null;
  data_criacao: string;
  data_atualizacao?: string | null;
}

export interface ParecerInputPayload {
  escola?: string | null;
  serie?: string | null;
  tipo_finalidade?: string | null;
  unidade_saude_referencia?: string | null;
  finalidade?: string | null;
  historico_desenvolvimento?: string | null;
  exame_estado_mental?: string | null;
  hipotese_diagnostica?: string | null;
  conduta_recomendacoes?: string | null;
  cid_classificacao?: 'CID-10' | 'CID-11' | null;
  cid_codigo?: string | null;
  autorizacao_responsavel_id?: string | null;
  autorizacao_responsavel_nome?: string | null;
  autorizacao_data?: string | null;
  autorizacao_forma?: string | null;
}

export interface ParecerEmitirPayload extends ParecerInputPayload {
  nome_profissional: string;
  registro_profissional: string;
  crm?: string | null;
  rqe?: string | null;
  local_emissao?: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

/**
 * Lista todos os pareceres do paciente.
 */
export async function fetchPareceres(pacienteId: string): Promise<ParecerListItem[]> {
  return apiRequest<ParecerListItem[]>(`/clinico/pacientes/${encodeURIComponent(pacienteId)}/pareceres`);
}

/**
 * Cria um novo rascunho de parecer conclusivo para o paciente.
 */
export async function createParecer(
  pacienteId: string,
  payload: ParecerInputPayload
): Promise<ParecerDetail> {
  return apiRequest<ParecerDetail>(`/clinico/pacientes/${encodeURIComponent(pacienteId)}/pareceres`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Consulta os detalhes de um parecer específico.
 */
export async function getParecerDetail(
  pacienteId: string,
  parecerId: string
): Promise<ParecerDetail> {
  return apiRequest<ParecerDetail>(
    `/clinico/pacientes/${encodeURIComponent(pacienteId)}/pareceres/${encodeURIComponent(parecerId)}`
  );
}

/**
 * Atualiza um rascunho de parecer conclusivo.
 */
export async function updateParecer(
  pacienteId: string,
  parecerId: string,
  payload: ParecerInputPayload
): Promise<ParecerDetail> {
  return apiRequest<ParecerDetail>(
    `/clinico/pacientes/${encodeURIComponent(pacienteId)}/pareceres/${encodeURIComponent(parecerId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
}

/**
 * Emite transacionalmente o parecer conclusivo, tornando-o imutável.
 */
export async function emitirParecer(
  pacienteId: string,
  parecerId: string,
  payload: ParecerEmitirPayload
): Promise<ParecerDetail> {
  return apiRequest<ParecerDetail>(
    `/clinico/pacientes/${encodeURIComponent(pacienteId)}/pareceres/${encodeURIComponent(parecerId)}/emitir`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

async function downloadAuthenticatedDocument(
  url: string,
  fallbackFileName: string,
  defaultErrorMsg: string
): Promise<void> {
  const token = localStorage.getItem('token');
  const headers = new Headers();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    let errorDetail = defaultErrorMsg;
    try {
      const errJson = await response.json();
      if (typeof errJson.detail === 'string') {
        errorDetail = errJson.detail;
      }
    } catch {
      // fallback
    }

    if (response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      throw new Error('Sessão expirada. Faça login novamente.');
    }
    if (response.status === 403) {
      throw new Error('Acesso negado. Apenas o perfil Doutora pode exportar pareceres.');
    }

    throw new Error(errorDetail);
  }

  let fileName = fallbackFileName;
  const disposition = response.headers.get('Content-Disposition');
  if (disposition && disposition.includes('filename=')) {
    const match = disposition.match(/filename="?([^"]+)"?/);
    if (match && match[1]) {
      fileName = match[1];
    }
  }

  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    setTimeout(() => {
      window.URL.revokeObjectURL(blobUrl);
    }, 1000);
  }
}

/**
 * Realiza o download autenticado do PDF do parecer emitido como Blob,
 * tratando erros e descartando a URL temporária.
 */
export async function downloadParecerPdf(
  pacienteId: string,
  parecerId: string,
  fallbackFileName: string = 'parecer_conclusivo.pdf'
): Promise<void> {
  const url = `${API_BASE_URL}/clinico/pacientes/${encodeURIComponent(pacienteId)}/pareceres/${encodeURIComponent(parecerId)}/pdf`;
  return downloadAuthenticatedDocument(url, fallbackFileName, 'Erro ao baixar o arquivo PDF.');
}

/**
 * Realiza o download autenticado do documento HL7 FHIR R4 (.fhir.json) do parecer emitido.
 */
export async function exportParecerFhir(
  pacienteId: string,
  parecerId: string,
  fallbackFileName: string = 'parecer_conclusivo.fhir.json'
): Promise<void> {
  const url = `${API_BASE_URL}/clinico/pacientes/${encodeURIComponent(pacienteId)}/pareceres/${encodeURIComponent(parecerId)}/fhir`;
  return downloadAuthenticatedDocument(url, fallbackFileName, 'Erro ao exportar o documento HL7 FHIR R4.');
}
