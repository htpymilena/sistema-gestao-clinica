import React, { useState } from 'react';
import {
  Users,
  Calendar,
  FileText,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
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
        <h2 className="text-[24px] font-semibold text-[#1B2A41] leading-tight tracking-tight mb-7">
          Módulos do Sistema
        </h2>

        {/* Grade de 3 colunas com espaçamento uniforme de ~28px */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[28px]">
          {/* Card 1 — Gestão de Pacientes */}
          <div
            onClick={handleCard1}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCard1();
              }
            }}
            className="group bg-white rounded-[14px] border border-[#C5D3E6] shadow-xs hover:shadow-md hover:border-[#8AB6E8] transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer"
          >
            <div>
              {/* Cabeçalho com fundo azul suave e contrastante */}
              <div className="bg-[#C2DBF8] p-6 border-b border-[#92BAEA] flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#92BAEA] shadow-xs flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5 text-[#1F4687]" aria-hidden="true" />
                </div>
                <h3 className="text-[17px] font-semibold text-[#1B2A41] leading-snug">
                  Gestão de Pacientes
                </h3>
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
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            </div>
          </div>

          {/* Card 2 — Agenda & Sessões */}
          <div
            onClick={handleCard2}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCard2();
              }
            }}
            className="group bg-white rounded-[14px] border border-[#C5D3E6] shadow-xs hover:shadow-md hover:border-[#8AB6E8] transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer"
          >
            <div>
              {/* Cabeçalho com fundo azul suave e contrastante */}
              <div className="bg-[#C2DBF8] p-6 border-b border-[#92BAEA] flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#92BAEA] shadow-xs flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-5 h-5 text-[#1F4687]" aria-hidden="true" />
                </div>
                <h3 className="text-[17px] font-semibold text-[#1B2A41] leading-snug">
                  Agenda & Sessões
                </h3>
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
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            </div>
          </div>

          {/* Card 3 — Prontuário Clínico */}
          <div
            onClick={handleCard3}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCard3();
              }
            }}
            className="group bg-white rounded-[14px] border border-[#C5D3E6] shadow-xs hover:shadow-md hover:border-[#8AB6E8] transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer"
          >
            <div>
              {/* Cabeçalho com fundo azul suave e contrastante */}
              <div className="bg-[#C2DBF8] p-6 border-b border-[#92BAEA] flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#92BAEA] shadow-xs flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-[#1F4687]" aria-hidden="true" />
                </div>
                <h3 className="text-[17px] font-semibold text-[#1B2A41] leading-snug">
                  Prontuário Clínico
                </h3>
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
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            </div>
          </div>

          {/* Card 4 — Parecer (Posicionado na 2ª linha, alinhado à 1ª coluna) */}
          <div
            onClick={handleCard4}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCard4();
              }
            }}
            className="group bg-white rounded-[14px] border border-[#C5D3E6] shadow-xs hover:shadow-md hover:border-[#8AB6E8] transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer"
          >
            <div>
              {/* Cabeçalho com fundo azul suave e contrastante */}
              <div className="bg-[#C2DBF8] p-6 border-b border-[#92BAEA] flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#92BAEA] shadow-xs flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-[#1F4687]" aria-hidden="true" />
                </div>
                <h3 className="text-[17px] font-semibold text-[#1B2A41] leading-snug">
                  Parecer
                </h3>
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
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Aviso de Restrição de Perfil (RBAC conforme RF08/RNF02) */}
      <Modal
        isOpen={restrictedModalOpen}
        onClose={() => setRestrictedModalOpen(false)}
        title="Acesso Restrito"
        maxWidth="max-w-md"
      >
        <div className="text-center space-y-4">
          <div className="a11y-alert-warning w-12 h-12 rounded-full bg-[#F6E6C8] border border-[#DDBE82] text-[#7A4F0B] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" aria-hidden="true" />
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
            <Button
              type="button"
              variant="primary"
              onClick={() => setRestrictedModalOpen(false)}
              className="w-full"
            >
              Entendido
            </Button>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
};
