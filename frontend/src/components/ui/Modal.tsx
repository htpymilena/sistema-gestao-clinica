import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
      <div className={`w-full ${maxWidth} bg-[#F7F9FC] border border-[#C5D3E6] rounded-[10px] shadow-xl overflow-hidden flex flex-col`}>
        {/* Cabeçalho do modal */}
        <div className="bg-[#DDE8F6] px-5 py-3.5 border-b border-[#C5D3E6] flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[#1F4687] tracking-[0.02em]">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="text-[#465A78] hover:text-[#1B2A41] transition-colors p-1 rounded-md focus:outline-none focus:ring-1 focus:ring-[#2B5FAE]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo */}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};
