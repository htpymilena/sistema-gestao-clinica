import React from 'react';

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
    secretaria: 'bg-[#D6E4F7] border-[#A9BDD8] text-[#1F4687]',
    doutora: 'bg-[#D5EBE3] border-[#9CCBB9] text-[#1F5E4B]',
    administracao: 'bg-[#F6E6C8] border-[#DDBE82] text-[#7A4F0B]',
    ativo: 'bg-[#D5EBE3] border-[#9CCBB9] text-[#1F5E4B]',
    inativo: 'bg-[#EBDCDC] border-[#CDA5A5] text-[#7A2E2E]',
    agendada: 'bg-[#D6E4F7] border-[#A9BDD8] text-[#1F4687]',
    realizada: 'bg-[#D5EBE3] border-[#9CCBB9] text-[#1F5E4B]',
    falta: 'bg-[#F6E6C8] border-[#DDBE82] text-[#7A4F0B]',
    cancelada: 'bg-[#EBDCDC] border-[#CDA5A5] text-[#7A2E2E] line-through',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[variant]}`}
    >
      {children}
    </span>
  );
};
