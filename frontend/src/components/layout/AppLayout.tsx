import React, { useState, useRef } from 'react';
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
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="min-h-screen bg-[#E8EEF6] flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#1F4687] focus:text-white focus:font-semibold focus:shadow-lg"
      >
        Pular para o conteúdo principal
      </a>

      {/* Barra lateral fixa no desktop e recolhível/drawer no mobile */}
      <Sidebar
        activeSection={activeSection}
        onNavigate={onNavigate}
        isOpenMobile={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        mobileMenuTriggerRef={mobileMenuTriggerRef}
      />

      {/* Área principal à direita da barra lateral */}
      <div className="flex-1 lg:ml-[240px] flex flex-col min-w-0 transition-all duration-300">
        <Topbar
          breadcrumbs={breadcrumbs}
          title={title}
          actions={topbarActions}
          onOpenMobileMenu={() => setIsMobileOpen(true)}
          mobileMenuTriggerRef={mobileMenuTriggerRef}
        />
        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
};
