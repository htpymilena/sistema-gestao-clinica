import React from 'react';
import { Menu } from 'lucide-react';

export interface TopbarProps {
  breadcrumbs: string[];
  title: string;
  actions?: React.ReactNode;
  onOpenMobileMenu?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  breadcrumbs,
  title,
  actions,
  onOpenMobileMenu,
}) => {
  return (
    <header className="min-h-[72px] bg-[#F7F9FC] border-b border-[#C5D3E6] px-4 sm:px-8 py-3 flex items-center justify-between sticky top-0 z-20 shadow-sm gap-4">
      <div className="flex items-center space-x-3">
        {/* Botão de abrir menu no Mobile */}
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 text-[#1F4687] hover:bg-[#DDE8F6] rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#2B5FAE]"
            aria-label="Abrir menu de navegação"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex flex-col text-left">
          {/* Caminho de navegação / Breadcrumb */}
          <div className="text-[12px] font-medium text-[#465A78] flex items-center space-x-1.5 flex-wrap">
            {breadcrumbs.map((crumb, index) => (
              <React.Fragment key={index}>
                <span className={index === breadcrumbs.length - 1 ? 'text-[#1F4687] font-semibold' : ''}>
                  {crumb}
                </span>
                {index < breadcrumbs.length - 1 && (
                  <span className="text-[#A9BDD8]">›</span>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Título da página */}
          <h1 className="text-[22px] sm:text-[24px] font-semibold text-[#1B2A41] leading-tight mt-0.5 tracking-tight">
            {title}
          </h1>
        </div>
      </div>

      {/* Barra de ações agrupada à direita */}
      {actions && <div className="flex items-center space-x-3 flex-shrink-0">{actions}</div>}
    </header>
  );
};
