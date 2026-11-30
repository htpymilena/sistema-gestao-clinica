import React, { useState } from 'react';
import { 
  Users, 
  Calendar, 
  FileText, 
  ArrowRight, 
  Lock,
  X 
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';

export interface PainelPrincipalProps {
  onNavigate: (section: string) => void;
  onOpenProntuarioSelection?: () => void;
}

export const PainelPrincipal: React.FC<PainelPrincipalProps> = ({
  onNavigate,
  onOpenProntuarioSelection,
}) => {
  const { user } = useAuth();
  const [restrictedModalOpen, setRestrictedModalOpen] = useState(false);
  const [restrictedModuleName, setRestrictedModuleName] = useState('');

  const isDoutora = user?.role === 'Doutora';

  const handleCard1 = () => {
    onNavigate('pacientes');
  };

  const handleCard2 = () => {
    onNavigate('agenda');
  };

  const handleCard3 = () => {
    if (isDoutora) {
      if (onOpenProntuarioSelection) {
        onOpenProntuarioSelection();
      } else {
        onNavigate('prontuario');
      }
    } else {
      setRestrictedModuleName('Prontuário Clínico');
      setRestrictedModalOpen(true);
    }
  };

  const handleCard4 = () => {
    if (isDoutora) {
      onNavigate('pareceres');
    } else {
      setRestrictedModuleName('Parecer');
      setRestrictedModalOpen(true);
    }
  };

  return (
    <AppLayout
      breadcrumbs={['Painel Principal']}
      title="Painel Principal"
      activeSection="painel"
      onNavigate={onNavigate}
    >
      <div className="max-w-[1280px] mx-auto">
        {/* Título da Área de Conteúdo Principal */}
        <h1 className="text-[30px] font-semibold text-[#1B2A41] leading-tight tracking-tight mb-7">
          Painel Principal
        </h1>

        {/* Grade de 3 colunas com espaçamento uniforme de ~28px */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[28px]">
          {/* Card 1 — Gestão de Pacientes */}
          <div 
            onClick={handleCard1}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleCard1()}
            className="group bg-white rounded-[14px] border border-[#C5D3E6] shadow-xs hover:shadow-md hover:border-[#8AB6E8] transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2B5FAE]"
          >
            <div>
              {/* Cabeçalho com fundo azul suave e contrastante */}
              <div className="bg-[#C2DBF8] p-6 border-b border-[#92BAEA] flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#92BAEA] shadow-xs flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5 text-[#1F4687]" />
                </div>
                <h2 className="text-[17px] font-semibold text-[#1B2A41] leading-snug">
                  Gestão de Pacientes
                </h2>
              </div>

              {/* Descrição */}
              <div className="p-6">
                <p className="text-[14px] text-[#465A78] leading-relaxed">
                  Cadastro de pacientes, endereços e responsáveis legais, busca e inativação lógica.
                </p>
              </div>
            </div>

            {/* Ação de Navegação com separador */}
            <div className="border-t border-[#D3DEEE] px-6 py-4 flex items-center justify-between text-[#2B5FAE] group-hover:text-[#1F4687] transition-colors">
              <span className="text-[14px] font-medium">Abrir módulo</span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 2 — Agenda & Sessões */}
          <div 
            onClick={handleCard2}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleCard2()}
            className="group bg-white rounded-[14px] border border-[#C5D3E6] shadow-xs hover:shadow-md hover:border-[#8AB6E8] transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2B5FAE]"
          >
            <div>
              {/* Cabeçalho com fundo azul suave e contrastante */}
              <div className="bg-[#C2DBF8] p-6 border-b border-[#92BAEA] flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#92BAEA] shadow-xs flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-5 h-5 text-[#1F4687]" />
                </div>
                <h2 className="text-[17px] font-semibold text-[#1B2A41] leading-snug">
                  Agenda & Sessões
                </h2>
              </div>

              {/* Descrição */}
              <div className="p-6">
                <p className="text-[14px] text-[#465A78] leading-relaxed">
                  Visões diárias e semanais, alteração de status e agendamentos de sessões.
                </p>
              </div>
            </div>

            {/* Ação de Navegação com separador */}
            <div className="border-t border-[#D3DEEE] px-6 py-4 flex items-center justify-between text-[#2B5FAE] group-hover:text-[#1F4687] transition-colors">
              <span className="text-[14px] font-medium">Abrir agenda</span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 3 — Prontuário Clínico */}
          <div 
            onClick={handleCard3}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleCard3()}
            className="group bg-white rounded-[14px] border border-[#C5D3E6] shadow-xs hover:shadow-md hover:border-[#8AB6E8] transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2B5FAE]"
          >
            <div>
              {/* Cabeçalho com fundo azul suave e contrastante */}
              <div className="bg-[#C2DBF8] p-6 border-b border-[#92BAEA] flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#92BAEA] shadow-xs flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-[#1F4687]" />
                </div>
                <h2 className="text-[17px] font-semibold text-[#1B2A41] leading-snug">
                  Prontuário Clínico
                </h2>
              </div>

              {/* Descrição */}
              <div className="p-6">
                <p className="text-[14px] text-[#465A78] leading-relaxed">
                  Anamnese inicial estruturada, texto livre e linha do tempo de anotações por sessão.
                </p>
              </div>
            </div>

            {/* Ação de Navegação com separador */}
            <div className="border-t border-[#D3DEEE] px-6 py-4 flex items-center justify-between text-[#2B5FAE] group-hover:text-[#1F4687] transition-colors">
              <span className="text-[14px] font-medium">Selecionar paciente</span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 4 — Parecer (Posicionado na 2ª linha, alinhado à 1ª coluna) */}
          <div 
            onClick={handleCard4}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleCard4()}
            className="group bg-white rounded-[14px] border border-[#C5D3E6] shadow-xs hover:shadow-md hover:border-[#8AB6E8] transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2B5FAE]"
          >
            <div>
              {/* Cabeçalho com fundo azul suave e contrastante */}
              <div className="bg-[#C2DBF8] p-6 border-b border-[#92BAEA] flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#92BAEA] shadow-xs flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-[#1F4687]" />
                </div>
                <h2 className="text-[17px] font-semibold text-[#1B2A41] leading-snug">
                  Parecer
                </h2>
              </div>

              {/* Descrição */}
              <div className="p-6">
                <p className="text-[14px] text-[#465A78] leading-relaxed">
                  Redação estruturada do Parecer Conclusivo, histórico clínico e exportação do laudo em PDF.
                </p>
              </div>
            </div>

            {/* Ação de Navegação com separador */}
            <div className="border-t border-[#D3DEEE] px-6 py-4 flex items-center justify-between text-[#2B5FAE] group-hover:text-[#1F4687] transition-colors">
              <span className="text-[14px] font-medium">Abrir parecer</span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Aviso de Restrição de Perfil (RBAC conforme RF08/RNF02) */}
      {restrictedModalOpen && (
        <div className="fixed inset-0 bg-[#1B2A41]/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-xl shadow-lg max-w-md w-full p-6 text-center space-y-4 relative">
            <button
              type="button"
              onClick={() => setRestrictedModalOpen(false)}
              className="absolute right-4 top-4 text-[#8C9BAE] hover:text-[#1B2A41] p-1 rounded-lg transition-colors"
              aria-label="Fechar modal"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-12 h-12 rounded-full bg-[#F6E6C8] border border-[#DDBE82] text-[#7A4F0B] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-[18px] font-semibold text-[#1B2A41]">
                Acesso Restrito
              </h3>
              <p className="text-[14px] text-[#465A78] mt-2 leading-relaxed">
                O módulo <strong>{restrictedModuleName}</strong> é restrito à doutora responsável clínica.
                Dados clínicos e laudos são protegidos conforme as normas de segurança do sistema.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setRestrictedModalOpen(false)}
                className="w-full py-2.5 px-4 bg-[#2B5FAE] hover:bg-[#1F4687] text-white text-[14px] font-medium rounded-lg transition-colors shadow-xs"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
