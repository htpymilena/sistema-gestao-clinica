const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export async function checkApiHealth(): Promise<{ status: string; message?: string }> {
  const response = await fetch('http://localhost:8000/health');
  if (!response.ok) {
    throw new Error(`Falha ao conectar com a API: HTTP ${response.status}`);
  }
  return response.json();
}

export async function checkApiRoot(): Promise<{ projeto: string; status: string; docs: string }> {
  const response = await fetch('http://localhost:8000/');
  if (!response.ok) {
    throw new Error(`Falha ao conectar com a API: HTTP ${response.status}`);
  }
  return response.json();
}

export async function checkApiV1Health(): Promise<{ status: string; message: string }> {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error(`Falha ao conectar com a API v1: HTTP ${response.status}`);
  }
  return response.json();
}
