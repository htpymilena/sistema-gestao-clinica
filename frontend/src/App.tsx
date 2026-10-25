import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { UserManagement } from './pages/UserManagement';
import { AppLayout } from './components/layout/AppLayout';
import { Panel } from './components/ui/Panel';
import { ShieldAlert } from 'lucide-react';

const MainContent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#E8EEF6] flex flex-col items-center justify-center text-[#465A78]">
        <div className="w-10 h-10 border-4 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-[15px] font-medium">Carregando sistema…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  // Se o perfil for Administração, renderiza a tela de gestão de usuários (CRUD)
  if (user?.role === 'Administração') {
    return <UserManagement />;
  }

  // Para outros perfis (Secretária ou Doutora)
  return (
    <AppLayout
      breadcrumbs={['Início', user?.role || 'Acesso']}
      title={`Painel da ${user?.role}`}
      activeSection={user?.role === 'Secretária' ? 'pacientes' : 'agenda'}
    >
      <div className="max-w-3xl mx-auto mt-6">
        <Panel title="Acesso ao Sistema">
          <div className="py-8 px-4 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#D6E4F7] text-[#1F4687] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="text-[20px] font-semibold text-[#1F4687]">
              Bem-vinda, {user?.nome}!
            </h2>
            <p className="text-[15px] text-[#465A78] max-w-lg mx-auto leading-relaxed">
              Você está autenticada com o perfil <strong className="text-[#1B2A41]">{user?.role}</strong>.
              A gestão de contas de funcionários é restrita à Administração.
              Os módulos de Pacientes (ATV-006) e Agenda (ATV-007) serão disponibilizados nas etapas seguintes do cronograma.
            </p>
          </div>
        </Panel>
      </div>
    </AppLayout>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainContent />
    </AuthProvider>
  );
}
