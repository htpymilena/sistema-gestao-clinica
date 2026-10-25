import React from 'react';

export interface TopbarProps {
  breadcrumbs: string[];
  title: string;
  actions?: React.ReactNode;
}

export const Topbar: React.FC<TopbarProps> = ({
  breadcrumbs,
  title,
  actions,
}) => {
  return (
    <header className="h-[72px] bg-[#F7F9FC] border-b border-[#C5D3E6] px-8 flex items-center justify-between sticky top-0 z-20 shadow-sm">
      <div className="flex flex-col text-left">
        {/* Caminho de navegação / Breadcrumb */}
        <div className="text-[12px] font-medium text-[#465A78] flex items-center space-x-1.5">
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
        <h1 className="text-[24px] font-semibold text-[#1B2A41] leading-tight mt-0.5 tracking-tight">
          {title}
        </h1>
      </div>

      {/* Barra de ações agrupada à direita */}
      {actions && <div className="flex items-center space-x-3">{actions}</div>}
    </header>
  );
};
