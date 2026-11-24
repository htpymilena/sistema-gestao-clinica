import React, { useState } from 'react';
import { AppLayout } from '../../components/layout/AppLayout';
import { PatientList } from './PatientList';
import { PatientForm } from './PatientForm';
import type { PacienteListItem, PacienteDetail } from '../../api/pacientes';

export interface PatientsPageProps {
  onNavigate: (section: string) => void;
  onSelectPatientForSchedule?: (pacienteId: string, pacienteNome: string) => void;
  onOpenProntuario?: (pacienteId: string) => void;
}

type ViewMode = 'list' | 'create' | 'edit' | 'view';

export const PatientsPage: React.FC<PatientsPageProps> = ({
  onNavigate,
  onSelectPatientForSchedule,
  onOpenProntuario,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  const handleNewPatient = () => {
    setSelectedPatientId(null);
    setViewMode('create');
  };

  const handleEditPatient = (id: string) => {
    setSelectedPatientId(id);
    setViewMode('edit');
  };

  const handleViewPatient = (id: string) => {
    setSelectedPatientId(id);
    setViewMode('view');
  };

  const handleCancelForm = () => {
    setSelectedPatientId(null);
    setViewMode('list');
  };

  const handleSaved = (_paciente: PacienteDetail) => {
    setSelectedPatientId(null);
    setViewMode('list');
  };

  const handleSaveAndSchedule = (paciente: PacienteDetail) => {
    if (onSelectPatientForSchedule) {
      onSelectPatientForSchedule(paciente.id, paciente.nome_completo);
    }
    onNavigate('agenda');
  };

  const handleScheduleFromList = (paciente: PacienteListItem) => {
    if (onSelectPatientForSchedule) {
      onSelectPatientForSchedule(paciente.id, paciente.nome_completo);
    }
    onNavigate('agenda');
  };

  // Breadcrumbs e Título dinâmicos
  let breadcrumbs = ['Início', 'Pacientes'];
  let title = 'Gestão de Pacientes';

  if (viewMode === 'create') {
    breadcrumbs = ['Início', 'Pacientes', 'Novo Paciente'];
    title = 'Cadastrar Novo Paciente';
  } else if (viewMode === 'edit') {
    breadcrumbs = ['Início', 'Pacientes', 'Edição Cadastral'];
    title = 'Editar Paciente';
  } else if (viewMode === 'view') {
    breadcrumbs = ['Início', 'Pacientes', 'Ficha Cadastral'];
    title = 'Visualizar Cadastro do Paciente';
  }

  return (
    <AppLayout
      breadcrumbs={breadcrumbs}
      title={title}
      activeSection="pacientes"
      onNavigate={onNavigate}
    >
      {viewMode === 'list' && (
        <PatientList
          onNewPatient={handleNewPatient}
          onEditPatient={handleEditPatient}
          onSchedulePatient={handleScheduleFromList}
          onViewPatient={handleViewPatient}
          onOpenProntuario={onOpenProntuario}
        />
      )}

      {(viewMode === 'create' || viewMode === 'edit' || viewMode === 'view') && (
        <PatientForm
          patientId={selectedPatientId}
          readOnly={viewMode === 'view'}
          onCancel={handleCancelForm}
          onSaved={handleSaved}
          onSaveAndSchedule={handleSaveAndSchedule}
        />
      )}
    </AppLayout>
  );
};
