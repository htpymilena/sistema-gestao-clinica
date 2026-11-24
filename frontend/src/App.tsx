import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { UserManagement } from './pages/UserManagement';
import { Agenda } from './pages/Agenda';
import { PatientsPage } from './pages/pacientes/PatientsPage';
import { Prontuario } from './pages/Prontuario';
import { AppLayout } from './components/layout/AppLayout';
import { Panel } from './components/ui/Panel';
import { FileText } from 'lucide-react';

const MainContent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [currentSection, setCurrentSection] = useState<string>('');
  const [patientForSchedule, setPatientForSchedule] = useState<{ id: string; nome: string } | null>(null);
  const [patientForProntuario, setPatientForProntuario] = useState<{ id: string; sessionId?: string } | null>(null);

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

  // Validação estrita de rotas por perfil (RBAC)
  const isSectionAllowed = (section: string): boolean => {
    if (user?.role === 'Administração') {
      return section === 'usuarios';
    }
    if (user?.role === 'Secretária') {
      return section === 'agenda' || section === 'pacientes';
    }
    if (user?.role === 'Doutora') {
      return section === 'agenda' || section === 'pacientes' || section === 'prontuario' || section === 'pareceres';
    }
    return false;
  };

  const defaultSection = user?.role === 'Administração' ? 'usuarios' : 'agenda';
  const activeSection = isSectionAllowed(currentSection) ? currentSection : defaultSection;

  // Gestão de Usuários
  if (activeSection === 'usuarios') {
    return <UserManagement onNavigate={(sec) => setCurrentSection(sec)} />;
  }

  // Gestão de Pacientes (ATV-006)
  if (activeSection === 'pacientes') {
    return (
      <PatientsPage
        onNavigate={(sec) => setCurrentSection(sec)}
        onSelectPatientForSchedule={(id, nome) => {
          setPatientForSchedule({ id, nome });
        }}
        onOpenProntuario={(id) => {
          setPatientForProntuario({ id });
          setCurrentSection('prontuario');
        }}
      />
    );
  }

  // Agenda de Consultas
  if (activeSection === 'agenda') {
    return (
      <Agenda
        initialPatientId={patientForSchedule?.id}
        onClearInitialPatient={() => setPatientForSchedule(null)}
        onNavigate={(sec) => setCurrentSection(sec)}
        onOpenProntuario={(pacienteId, sessaoId) => {
          setPatientForProntuario({ id: pacienteId, sessionId: sessaoId });
          setCurrentSection('prontuario');
        }}
      />
    );
  }

  // Prontuário Clínico Eletrônico (Doutora - ATV-008)
  if (activeSection === 'prontuario') {
    return (
      <Prontuario
        initialPatientId={patientForProntuario?.id}
        initialSessionId={patientForProntuario?.sessionId}
        onNavigate={(sec) => {
          if (sec !== 'prontuario') {
            setPatientForProntuario(null);
          }
          setCurrentSection(sec);
        }}
      />
    );
  }

  // Seção de Pareceres (Doutora)
  if (activeSection === 'pareceres') {
    return (
      <AppLayout
        breadcrumbs={['Início', 'Pareceres']}
        title="Pareceres Conclusivos"
        activeSection="pareceres"
        onNavigate={(sec) => setCurrentSection(sec)}
      >
        <div className="max-w-3xl mx-auto mt-6">
          <Panel title="Pareceres Clínicos">
            <div className="py-8 px-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#D5EBE3] text-[#1F5E4B] flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h2 className="text-[20px] font-semibold text-[#1F5E4B]">
                Módulo de Parecer Conclusivo e PDF
              </h2>
              <p className="text-[15px] text-[#465A78] max-w-lg mx-auto leading-relaxed">
                A redação e exportação do Parecer Conclusivo em PDF serão implementadas na Atividade 9.
              </p>
            </div>
          </Panel>
        </div>
      </AppLayout>
    );
  }

  return (
    <Agenda
      initialPatientId={patientForSchedule?.id}
      onClearInitialPatient={() => setPatientForSchedule(null)}
      onNavigate={(sec) => setCurrentSection(sec)}
    />
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainContent />
    </AuthProvider>
  );
}
