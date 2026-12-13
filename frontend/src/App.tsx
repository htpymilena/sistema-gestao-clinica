import React, { useState } from 'react';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { UserManagement } from './pages/UserManagement';
import { Agenda } from './pages/Agenda';
import { PatientsPage } from './pages/pacientes/PatientsPage';
import { Prontuario } from './pages/Prontuario';
import { PareceresPage } from './pages/Pareceres';
import { PainelPrincipal } from './pages/PainelPrincipal';

const MainContent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [currentSection, setCurrentSection] = useState<string>('');
  const [patientForSchedule, setPatientForSchedule] = useState<{ id: string; nome: string } | null>(null);
  const [patientForProntuario, setPatientForProntuario] = useState<{ id: string; sessionId?: string } | null>(null);
  const [patientForParecer, setPatientForParecer] = useState<{ id: string } | null>(null);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-[#E8EEF6] flex flex-col items-center justify-center text-[#465A78]"
      >
        <div
          className="w-10 h-10 border-4 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mb-4"
          aria-hidden="true"
        ></div>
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
      return section === 'painel' || section === 'agenda' || section === 'pacientes';
    }
    if (user?.role === 'Doutora') {
      return section === 'painel' || section === 'agenda' || section === 'pacientes' || section === 'prontuario' || section === 'pareceres';
    }
    return false;
  };

  const defaultSection = user?.role === 'Administração' ? 'usuarios' : 'painel';
  const activeSection = isSectionAllowed(currentSection) ? currentSection : defaultSection;

  // Painel Principal (Tela inicial central de navegação)
  if (activeSection === 'painel') {
    return (
      <PainelPrincipal
        onNavigate={(sec) => setCurrentSection(sec)}
        onOpenProntuarioSelection={() => {
          setPatientForProntuario(null);
          setCurrentSection('prontuario');
        }}
      />
    );
  }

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
        onOpenParecer={(pacienteId) => {
          setPatientForParecer({ id: pacienteId });
          setCurrentSection('pareceres');
        }}
      />
    );
  }

  // Seção de Pareceres (Doutora - ATV-009)
  if (activeSection === 'pareceres') {
    return (
      <PareceresPage
        initialPatientId={patientForParecer?.id}
        onNavigate={(sec) => {
          if (sec !== 'pareceres') {
            setPatientForParecer(null);
          }
          setCurrentSection(sec);
        }}
      />
    );
  }

  return (
    <PainelPrincipal
      onNavigate={(sec) => setCurrentSection(sec)}
      onOpenProntuarioSelection={() => {
        setPatientForProntuario(null);
        setCurrentSection('prontuario');
      }}
    />
  );
};

export default function App() {
  return (
    <AccessibilityProvider>
      <AuthProvider>
        <MainContent />
      </AuthProvider>
    </AccessibilityProvider>
  );
}
