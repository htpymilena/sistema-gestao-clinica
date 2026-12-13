import React from 'react';

export interface PanelProps {
  title?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  footerActions?: React.ReactNode;
  className?: string;
}

export const Panel: React.FC<PanelProps> = ({
  title,
  headerActions,
  children,
  footerActions,
  className = '',
}) => {
  return (
    <section className={`bg-[#F7F9FC] border border-[#C5D3E6] rounded-[10px] shadow-sm flex flex-col ${className}`}>
      {title && (
        <div className="bg-[#DDE8F6] px-5 py-3 border-b border-[#C5D3E6] rounded-t-[9px] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-[#1F4687] uppercase tracking-[0.06em]">
            {title}
          </h2>
          {headerActions && <div className="w-full sm:w-auto">{headerActions}</div>}
        </div>
      )}
      <div className="p-5 flex-1">{children}</div>
      {footerActions && (
        <div className="bg-[#F1F5FB] px-5 py-3 border-t border-[#C5D3E6] rounded-b-[9px] flex flex-wrap items-center justify-end gap-2">
          {footerActions}
        </div>
      )}
    </section>
  );
};
