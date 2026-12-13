import React from 'react';
import { Menu } from 'lucide-react';
import { AccessibilityPanel } from '../ui/AccessibilityPanel';

export interface TopbarProps {
  breadcrumbs: string[];
  title: string;
  actions?: React.ReactNode;
  onOpenMobileMenu?: () => void;
  mobileMenuTriggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export const Topbar: React.FC<TopbarProps> = ({
  breadcrumbs,
  title,
  actions,
  onOpenMobileMenu,
  mobileMenuTriggerRef,
}) => {
  return (
    <header className="a11y-header-unstick min-h-[72px] bg-[#F7F9FC] border-b border-[#C5D3E6] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between sticky top-0 z-20 shadow-sm gap-3">
      <div className="flex items-center space-x-3 min-w-0">
        {/* Botão de abrir menu no Mobile */}
        {onOpenMobileMenu && (
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 text-[#1F4687] hover:bg-[#DDE8F6] rounded-lg transition-colors"
            aria-label="Abrir menu de navegação"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
        )}

        <div className="flex flex-col text-left min-w-0">
          {/* Caminho de navegação / Breadcrumb */}
          <nav
            aria-label="Caminho de navegação"
            className="text-[12px] font-medium text-[#465A78] flex items-center space-x-1.5 flex-wrap"
          >
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <React.Fragment key={index}>
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={isLast ? 'text-[#1F4687] font-semibold' : ''}
                  >
                    {crumb}
                  </span>
                  {!isLast && (
                    <span className="text-[#465A78]" aria-hidden="true">›</span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Título da página */}
          <h1 className="text-[22px] sm:text-[24px] font-semibold text-[#1B2A41] leading-tight mt-0.5 tracking-tight break-words">
            {title}
          </h1>
        </div>
      </div>

      {/* Barra de ações agrupada à direita */}
      <div className="flex items-center flex-wrap justify-end gap-2.5 flex-shrink-0">
        <AccessibilityPanel variant="topbar" />
        {actions && <div className="flex items-center flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
};
