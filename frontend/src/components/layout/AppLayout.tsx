import React, { useState } from 'react';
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
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#E8EEF6] flex">
      {/* Barra lateral fixa no desktop e recolhível/drawer no mobile */}
      <Sidebar 
        activeSection={activeSection} 
        onNavigate={onNavigate}
        isOpenMobile={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      {/* Área principal à direita da barra lateral */}
      <div className="flex-1 lg:ml-[240px] flex flex-col min-w-0 transition-all duration-300">
        <Topbar
          breadcrumbs={breadcrumbs}
          title={title}
          actions={topbarActions}
          onOpenMobileMenu={() => setIsMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
