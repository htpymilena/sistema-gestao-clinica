import React from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export interface AppLayoutProps {
  breadcrumbs: string[];
  title: string;
  topbarActions?: React.ReactNode;
  children: React.ReactNode;
  activeSection?: string;
  onNavigate?: (section: string) => void;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  breadcrumbs,
  title,
  topbarActions,
  children,
  activeSection,
  onNavigate,
}) => {
  return (
    <div className="min-h-screen bg-[#E8EEF6] flex">
      {/* Barra lateral fixa de 240px */}
      <Sidebar activeSection={activeSection} onNavigate={onNavigate} />

      {/* Área principal à direita da barra lateral */}
      <div className="flex-1 ml-[240px] flex flex-col min-w-0">
        <Topbar
          breadcrumbs={breadcrumbs}
          title={title}
          actions={topbarActions}
        />
        <main className="flex-1 p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
