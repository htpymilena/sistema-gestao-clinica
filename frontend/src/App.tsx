import React, { useState, useEffect } from 'react';
import { Server, Database, Layout, CheckCircle2, AlertCircle, RefreshCw, ExternalLink, ShieldCheck } from 'lucide-react';
import { checkApiHealth, checkApiRoot } from './api/client';

export const App: React.FC = () => {
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [apiDetails, setApiDetails] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const verifyBackend = async () => {
    setLoading(true);
    try {
      const health = await checkApiHealth();
      const root = await checkApiRoot();
      if (health.status === 'healthy') {
        setApiStatus('online');
        setApiDetails(`${root.projeto} - Status: ${root.status}`);
      } else {
        setApiStatus('offline');
        setApiDetails('Resposta inesperada da API');
      }
    } catch {
      setApiStatus('offline');
      setApiDetails('Não foi possível conectar ao back-end (porta 8000). Certifique-se de que a API está em execução.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    verifyBackend();
  }, []);

  return (
    <div className="min-h-screen bg-[#E8EEF6] text-[#1B2A41] flex flex-col font-sans">
      {/* Top Header */}
      <header className="bg-[#1E3A66] text-white px-8 py-4 shadow-md flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-[#2B5FAE] flex items-center justify-center font-bold text-lg tracking-wider text-white">
            SC
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Sistema de Apoio à Clínica</h1>
            <p className="text-xs text-blue-200">Ambiente e Arquitetura Base</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#2B5FAE] text-white border border-blue-400">
            ATV-004
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-700 text-white">
            Configuração Base
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 flex flex-col gap-8">
        {/* Welcome Banner */}
        <section className="bg-[#F7F9FC] border border-[#D0D9E5] rounded-xl p-8 shadow-sm">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#2B5FAE] uppercase tracking-wider mb-2 block">
              Atividade 004 • Configuração do Projeto Base
            </span>
            <h2 className="text-2xl font-bold text-[#1E3A66] mb-3">
              Estrutura Base do Projeto Operacional
            </h2>
            <p className="text-[#465A78] text-base leading-relaxed">
              O ambiente de desenvolvimento do <strong>Sistema de Apoio à Clínica</strong> foi inicializado com sucesso.
              A arquitetura é composta pela API REST em <strong>FastAPI</strong>, a aplicação web em <strong>React + Vite + TypeScript</strong> com design tokens oficiais, e o banco de dados <strong>PostgreSQL</strong> orquestrados via Docker Compose.
            </p>
          </div>
        </section>

        {/* Stack Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Back-end Card */}
          <div className="bg-[#F7F9FC] border border-[#D0D9E5] rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-lg bg-[#D6E4F7] text-[#1E3A66] flex items-center justify-center mb-4">
                <Server className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1E3A66] mb-1">Back-end REST</h3>
              <p className="text-xs text-[#2B5FAE] font-medium mb-3">FastAPI • Python 3.11+</p>
              <ul className="text-sm text-[#465A78] space-y-2">
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>FastAPI + Uvicorn</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>SQLAlchemy 2.0 ORM</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Alembic (Migrações)</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Pydantic v2 (Validações)</span>
                </li>
              </ul>
            </div>
            <div className="mt-6 pt-4 border-t border-[#D0D9E5]">
              <a
                href="http://localhost:8000/api/v1/docs"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center text-sm font-semibold text-[#2B5FAE] hover:text-[#1E3A66] transition-colors"
              >
                Swagger API Docs <ExternalLink className="w-4 h-4 ml-1" />
              </a>
            </div>
          </div>

          {/* Front-end Card */}
          <div className="bg-[#F7F9FC] border border-[#D0D9E5] rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-lg bg-[#D6E4F7] text-[#1E3A66] flex items-center justify-center mb-4">
                <Layout className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1E3A66] mb-1">Front-end SPA</h3>
              <p className="text-xs text-[#2B5FAE] font-medium mb-3">React 18 • Vite • TypeScript</p>
              <ul className="text-sm text-[#465A78] space-y-2">
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>React 18 + Vite Bundler</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>TypeScript Estrito</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Tailwind CSS + Paleta Oficial</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Tipografia IBM Plex Sans</span>
                </li>
              </ul>
            </div>
            <div className="mt-6 pt-4 border-t border-[#D0D9E5]">
              <span className="text-xs text-[#465A78]">Porta Padrão: 3000 (Docker) / 5173 (Dev)</span>
            </div>
          </div>

          {/* Database Card */}
          <div className="bg-[#F7F9FC] border border-[#D0D9E5] rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-lg bg-[#D6E4F7] text-[#1E3A66] flex items-center justify-center mb-4">
                <Database className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1E3A66] mb-1">Banco de Dados</h3>
              <p className="text-xs text-[#2B5FAE] font-medium mb-3">PostgreSQL 15 • Alpine</p>
              <ul className="text-sm text-[#465A78] space-y-2">
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>PostgreSQL 15 em Contêiner</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Healthcheck com pg_isready</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Volume Persistente de Dados</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Driver psycopg2-binary</span>
                </li>
              </ul>
            </div>
            <div className="mt-6 pt-4 border-t border-[#D0D9E5]">
              <span className="text-xs text-[#465A78]">Porta Padrão: 5432</span>
            </div>
          </div>
        </section>

        {/* API Health Check Status Box */}
        <section className="bg-[#F7F9FC] border border-[#D0D9E5] rounded-xl p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              {apiStatus === 'online' ? (
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              ) : apiStatus === 'checking' ? (
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
                  <RefreshCw className="w-6 h-6 animate-spin" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                  <AlertCircle className="w-6 h-6" />
                </div>
              )}
              <div>
                <h4 className="font-bold text-[#1E3A66]">
                  Status da Conexão Back-end:{' '}
                  <span
                    className={
                      apiStatus === 'online'
                        ? 'text-emerald-700'
                        : apiStatus === 'checking'
                        ? 'text-blue-700'
                        : 'text-amber-700'
                    }
                  >
                    {apiStatus === 'online'
                      ? 'Operacional (Online)'
                      : apiStatus === 'checking'
                      ? 'Verificando…'
                      : 'Aguardando Servidor'}
                  </span>
                </h4>
                <p className="text-xs text-[#465A78] mt-0.5">{apiDetails || 'Testando endpoint /health...'}</p>
              </div>
            </div>

            <button
              onClick={verifyBackend}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 bg-[#2B5FAE] hover:bg-[#1E3A66] text-white text-sm font-semibold rounded-lg shadow transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Testar Conexão Novamente
            </button>
          </div>
        </section>

        {/* Architecture Specs */}
        <section className="bg-[#F7F9FC] border border-[#D0D9E5] rounded-xl p-6 shadow-sm">
          <div className="flex items-center space-x-2 mb-4 text-[#1E3A66]">
            <ShieldCheck className="w-5 h-5 text-[#2B5FAE]" />
            <h3 className="font-bold text-base">Diretrizes do Ambiente (ATV-004)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#465A78]">
            <div className="p-3 bg-white rounded-lg border border-[#D0D9E5]">
              <strong className="text-[#1B2A41] block mb-1">Docker Compose:</strong>
              Orquestração declarativa dos serviços <code>backend</code>, <code>frontend</code> e <code>db</code> com rede compartilhada e volumes persistentes.
            </div>
            <div className="p-3 bg-white rounded-lg border border-[#D0D9E5]">
              <strong className="text-[#1B2A41] block mb-1">Padrão de Código:</strong>
              API REST com documentação OpenAPI/Swagger automática e SPA com tipagem TypeScript estrita e ESLint/Oxlint.
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#D0D9E5] bg-white py-4 text-center text-xs text-[#465A78]">
        Sistema de Apoio à Clínica • Atividade 004: Ambiente & Base do Projeto
      </footer>
    </div>
  );
};

export default App;
