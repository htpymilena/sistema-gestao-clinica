import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  Users, 
  Calendar, 
  UserSquare2, 
  ClipboardList,
  FileText, 
  LogOut, 
  Activity 
} from 'lucide-react';

interface SidebarProps {
  activeSection?: string;
  onNavigate?: (section: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection = 'usuarios',
  onNavigate,
}) => {
  const { user, logout } = useAuth();

  // Menu por perfil de acordo com a seção 4 de design-e-layout.md
  // Secretária: Agenda · Pacientes
  // Doutora: Agenda · Pacientes · Pareceres
  // Administração: Usuários
  const getMenuItems = () => {
    const role = user?.role || 'Administração';
    const items = [];

    if (role === 'Secretária') {
      items.push(
        { id: 'agenda', label: 'Agenda', icon: Calendar },
        { id: 'pacientes', label: 'Pacientes', icon: UserSquare2 }
      );
    } else if (role === 'Doutora') {
      items.push(
        { id: 'agenda', label: 'Agenda', icon: Calendar },
        { id: 'pacientes', label: 'Pacientes', icon: UserSquare2 },
        { id: 'prontuario', label: 'Prontuário', icon: ClipboardList },
        { id: 'pareceres', label: 'Pareceres', icon: FileText }
      );
    } else {
      // Administração: apenas gestão de contas de acesso (Usuários)
      items.push(
        { id: 'usuarios', label: 'Usuários', icon: Users }
      );
    }
    return items;
  };

  const menuItems = getMenuItems();

  return (
    <aside className="w-[240px] bg-[#1E3A66] text-[#F7F9FC] flex flex-col h-screen fixed left-0 top-0 z-30 select-none shadow-md">
      {/* Topo / Logo */}
      <div className="h-[72px] px-6 border-b border-[#2B5FAE]/40 flex items-center space-x-3">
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

      {/* Navegação */}
      <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold text-[#A9BDD8] uppercase tracking-[0.08em]">
          Menu Principal
        </div>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate && onNavigate(item.id)}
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

      {/* Rodapé / Usuário e Logout */}
      <div className="p-4 border-t border-[#2B5FAE]/40 bg-[#162C4E]">
        <div className="flex items-center space-x-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-[#2B5FAE] flex items-center justify-center text-white text-[13px] font-semibold">
            {user?.nome ? user.nome.slice(0, 2).toUpperCase() : 'AD'}
          </div>
          <div className="flex flex-col min-w-0 flex-1 text-left">
            <span className="text-[13px] font-semibold text-white truncate" title={user?.nome}>
              {user?.nome || 'Usuário'}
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
  );
};
