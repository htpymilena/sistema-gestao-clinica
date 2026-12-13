import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { AccessibilityPanel } from '../components/ui/AccessibilityPanel';
import { Activity, AlertCircle, Lock, X } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !senha) {
      setError('Por favor, informe o e-mail e a senha de acesso.');
      return;
    }

    setIsLoading(true);
    try {
      await login(email.trim(), senha);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Falha ao autenticar. Verifique suas credenciais.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E8EEF6] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] flex justify-end mb-3 relative z-30">
        <AccessibilityPanel variant="login" />
      </div>

      <main className="w-full max-w-[420px] bg-[#F7F9FC] border border-[#C5D3E6] rounded-[10px] shadow-lg overflow-hidden flex flex-col">
        {/* Faixa superior azul de cabeçalho */}
        <div className="bg-[#DDE8F6] px-8 py-6 border-b border-[#C5D3E6] flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-xl bg-[#2B5FAE] flex items-center justify-center text-white mb-3 shadow-md">
            <Activity className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-[22px] font-semibold text-[#1F4687] tracking-tight">
            Sistema de Apoio à Clínica
          </h1>
          <p className="text-[13px] text-[#465A78] mt-1 font-medium">
            Acesso restrito para funcionários e profissionais
          </p>
        </div>

        {/* Formulário de autenticação */}
        <div className="p-6 sm:p-8">
          {error && (
            <div
              role="alert"
              aria-live="assertive"
              aria-atomic="true"
              className="a11y-alert-error mb-6 p-3.5 bg-[#EBDCDC] border border-[#CDA5A5] rounded-lg flex items-start justify-between gap-2.5 text-left animate-fadeIn"
            >
              <div className="flex items-start space-x-2.5 min-w-0">
                <AlertCircle className="w-5 h-5 text-[#7A2E2E] flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <span className="text-[13px] font-medium text-[#7A2E2E] leading-snug block">
                    {error}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Fechar mensagem de erro"
                className="text-[#7A2E2E] hover:opacity-75 p-0.5 rounded shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <p className="text-[12px] text-[#465A78] mb-4">
            Campos marcados com <span className="font-bold text-[#7A2E2E]">*</span> são obrigatórios.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="E-mail de acesso"
              type="email"
              required
              placeholder="ex: usuario@clinica.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              autoComplete="email"
            />

            <Input
              label="Senha de acesso"
              type="password"
              required
              placeholder="••••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              disabled={isLoading}
              autoComplete="current-password"
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                isLoading={isLoading}
                loadingText="Entrando no sistema…"
              >
                <Lock className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />
                <span>Entrar no sistema</span>
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};
