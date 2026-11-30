import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  LayoutDashboard,
  Users, 
  Calendar, 
  UserSquare2, 
  ClipboardList,
  FileText, 
  LogOut, 
  Activity,
  X
} from 'lucide-react';

interface SidebarProps {
  activeSection?: string;
  onNavigate?: (section: string) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection = 'painel',
  onNavigate,
  isOpenMobile = false,
  onCloseMobile,
}) => {
  const { user, logout } = useAuth();

  // Menu por perfil de acordo com as regras de acesso:
  // Secretária: Painel Principal · Agenda · Pacientes
  // Doutora: Painel Principal · Agenda · Pacientes · Prontuário · Pareceres
  // Administração: Apenas Usuários (sem Painel Principal)
  const getMenuItems = () => {
    const role = user?.role || 'Administração';

    if (role === 'Secretária') {
      return [
        { id: 'painel', label: 'Painel Principal', icon: LayoutDashboard },
        { id: 'agenda', label: 'Agenda', icon: Calendar },
        { id: 'pacientes', label: 'Pacientes', icon: UserSquare2 },
      ];
    }
    
    if (role === 'Doutora') {
      return [
        { id: 'painel', label: 'Painel Principal', icon: LayoutDashboard },
        { id: 'agenda', label: 'Agenda', icon: Calendar },
        { id: 'pacientes', label: 'Pacientes', icon: UserSquare2 },
        { id: 'prontuario', label: 'Prontuário', icon: ClipboardList },
        { id: 'pareceres', label: 'Pareceres', icon: FileText },
      ];
    }

    // Administração: apenas gestão de contas de acesso (Usuários)
    return [
      { id: 'usuarios', label: 'Usuários', icon: Users },
    ];
  };

  const menuItems = getMenuItems();

  const handleItemClick = (id: string) => {
    if (onNavigate) {
      onNavigate(id);
    }
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Backdrop para dispositivos móveis quando o menu lateral está expandido */}
      {isOpenMobile && (
        <div 
          className="fixed inset-0 bg-[#1B2A41]/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside 
        className={`w-[240px] bg-[#1E3A66] text-[#F7F9FC] flex flex-col h-screen fixed left-0 top-0 z-50 select-none shadow-md transition-transform duration-300 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Topo / Logo */}
        <div className="h-[72px] px-6 border-b border-[#2B5FAE]/40 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-[#2B5FAE] flex items-center justify-center text-white shadow-inner">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-[15px] leading-tight text-white tracking-wide">
                Apoio à Clínica
              </span>
              <span className="text-[11px] text-[#A9BDD8] tracking-wider uppercase font-medium">
                Gestão Integrada
              </span>
            </div>
          </div>

          {/* Botão de Fechar no Mobile */}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 text-[#A9BDD8] hover:text-white rounded-lg hover:bg-[#2B5FAE]/40 transition-colors"
              aria-label="Fechar menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navegação */}
        <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id)}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-[14px] font-medium transition-all ${
                  isActive
                    ? 'bg-[#2B5FAE] text-white shadow-sm font-semibold'
                    : 'text-[#D6E4F7] hover:bg-[#2B5FAE]/30 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#A9BDD8]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Rodapé / Usuário Real e Logout */}
        <div className="p-4 border-t border-[#2B5FAE]/40 bg-[#162C4E]">
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-[#2B5FAE] flex items-center justify-center text-white text-[13px] font-semibold">
              {user?.nome ? user.nome.slice(0, 2).toUpperCase() : 'US'}
            </div>
            <div className="flex flex-col min-w-0 flex-1 text-left">
              <span className="text-[13px] font-semibold text-white truncate" title={user?.nome}>
                {user?.nome || 'Profissional'}
              </span>
              <span className="text-[11px] text-[#A9BDD8] truncate font-medium">
                {user?.role || 'Acesso'}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center space-x-2 py-2 px-3 text-[13px] font-medium text-[#D6E4F7] hover:text-white hover:bg-[#2B5FAE]/40 rounded-md transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair do sistema</span>
          </button>
        </div>
      </aside>
    </>
  );
};
