import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';

export interface BadgeProps {
  variant:
    | 'secretaria'
    | 'doutora'
    | 'administracao'
    | 'ativo'
    | 'inativo'
    | 'agendada'
    | 'realizada'
    | 'falta'
    | 'cancelada';
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ variant, children }) => {
  const styles: Record<BadgeProps['variant'], string> = {
    secretaria: 'a11y-status-secretaria bg-[#D6E4F7] border-[#A9BDD8] text-[#1F4687]',
    doutora: 'a11y-status-doutora bg-[#D5EBE3] border-[#9CCBB9] text-[#1F5E4B]',
    administracao: 'a11y-status-administracao bg-[#F6E6C8] border-[#DDBE82] text-[#7A4F0B]',
    ativo: 'a11y-status-ativo bg-[#D5EBE3] border-[#9CCBB9] text-[#1F5E4B]',
    inativo: 'a11y-status-inativo bg-[#EBDCDC] border-[#CDA5A5] text-[#7A2E2E]',
    agendada: 'a11y-status-agendada bg-[#CBE2FE] border-[#60A5FA] text-[#1E3A8A]',
    realizada: 'a11y-status-realizada bg-[#BAEED6] border-[#38A169] text-[#14532D]',
    falta: 'a11y-status-falta bg-[#FEF08A] border-[#EAB308] text-[#78350F]',
    cancelada: 'a11y-status-cancelada bg-[#FECDD3] border-[#F87171] text-[#7F1D1D]',
  };

  const renderIcon = () => {
    switch (variant) {
      case 'ativo':
      case 'realizada':
        return <CheckCircle2 className="w-3 h-3 mr-1 shrink-0" aria-hidden="true" />;
      case 'inativo':
      case 'cancelada':
        return <XCircle className="w-3 h-3 mr-1 shrink-0" aria-hidden="true" />;
      case 'agendada':
        return <Clock className="w-3 h-3 mr-1 shrink-0" aria-hidden="true" />;
      case 'falta':
        return <AlertTriangle className="w-3 h-3 mr-1 shrink-0" aria-hidden="true" />;
      default:
        return null;
    }
  };

  return (
    <span
      className={`a11y-badge inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[variant]}`}
    >
      {renderIcon()}
      <span>{children}</span>
    </span>
  );
};
