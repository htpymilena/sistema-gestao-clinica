import React, { useState, useRef, useEffect, useId } from 'react';
import {
  Accessibility,
  Contrast,
  Palette,
  RotateCcw,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { FONT_SCALE_OPTIONS, type FontScale } from '../../utils/accessibility';

export interface AccessibilityPanelProps {
  variant?: 'topbar' | 'login';
}

export const AccessibilityPanel: React.FC<AccessibilityPanelProps> = ({
  variant = 'topbar',
}) => {
  const {
    preferences,
    systemReducedMotion,
    setFontScale,
    toggleHighContrast,
    toggleColorBlindPalette,
    toggleReducedMotion,
    resetPreferences,
  } = useAccessibility();

  const [isOpen, setIsOpen] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstControlRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const headingId = `${baseId}-heading`;
  const fontGroupLabelId = `${baseId}-font-label`;

  const hasCustomPrefs =
    preferences.fontScale !== 100 ||
    preferences.highContrast ||
    preferences.colorBlindPalette ||
    preferences.reducedMotion;

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const frame = requestAnimationFrame(() => {
        firstControlRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
    }
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleSelectScale = (scale: FontScale) => {
    setFontScale(scale);
    setLiveAnnouncement(`Tamanho do texto ajustado para ${scale}%.`);
  };

  const handleToggleContrast = () => {
    const next = !preferences.highContrast;
    toggleHighContrast();
    setLiveAnnouncement(next ? 'Alto contraste ativado.' : 'Alto contraste desativado.');
  };

  const handleToggleColorBlind = () => {
    const next = !preferences.colorBlindPalette;
    toggleColorBlindPalette();
    setLiveAnnouncement(
      next
        ? 'Paleta alternativa para daltonismo ativada.'
        : 'Paleta alternativa para daltonismo desativada.'
    );
  };

  const handleToggleReducedMotion = () => {
    const next = !preferences.reducedMotion;
    toggleReducedMotion();
    setLiveAnnouncement(
      next ? 'Redução de estímulos ativada.' : 'Redução de estímulos desativada.'
    );
  };

  const handleReset = () => {
    resetPreferences();
    setLiveAnnouncement('Preferências de acessibilidade restauradas para os padrões.');
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-haspopup="dialog"
        aria-label="Abrir preferências de acessibilidade"
        className={`a11y-trigger inline-flex items-center gap-2 rounded-lg border font-medium transition-colors cursor-pointer ${
          variant === 'login'
            ? 'min-h-[40px] px-3.5 py-2 text-[13px] bg-[#F7F9FC] border-[#A9BDD8] text-[#1F4687] hover:bg-[#DDE8F6] shadow-xs'
            : 'min-h-[40px] px-3 py-2 text-[13px] bg-[#EEF3FA] border-[#A9BDD8] text-[#1F4687] hover:bg-[#DDE8F6]'
        }`}
      >
        <Accessibility className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="whitespace-nowrap">Acessibilidade</span>
        {hasCustomPrefs && (
          <span
            className="inline-block w-2 h-2 rounded-full bg-[#2B5FAE]"
            aria-label="Preferências personalizadas ativas"
            title="Preferências personalizadas ativas"
          />
        )}
      </button>

      {isOpen && (
        <div
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={headingId}
          className="a11y-panel fixed sm:absolute right-3 sm:right-0 top-[74px] sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-[350px] max-w-[380px] max-h-[calc(100vh-5.5rem)] overflow-y-auto bg-[#F7F9FC] border border-[#A9BDD8] rounded-[12px] shadow-xl z-50 text-left"
        >
          {/* Cabeçalho do painel */}
          <div className="bg-[#DDE8F6] px-4 py-3 border-b border-[#C5D3E6] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Accessibility className="w-4 h-4 text-[#1F4687] shrink-0" aria-hidden="true" />
              <h2
                id={headingId}
                className="text-[14px] font-semibold text-[#1F4687] leading-snug"
              >
                Preferências de Acessibilidade
              </h2>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Fechar painel de acessibilidade"
              className="p-1.5 rounded-md text-[#1F4687] hover:bg-[#C5D3E6]/60 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-4 space-y-4">
            {/* Tamanho do texto */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Type className="w-4 h-4 text-[#1F4687] shrink-0" aria-hidden="true" />
                <span
                  id={fontGroupLabelId}
                  className="text-[13px] font-semibold text-[#1B2A41]"
                >
                  Tamanho do texto
                </span>
              </div>
              <div
                role="group"
                aria-labelledby={fontGroupLabelId}
                className="grid grid-cols-4 gap-1.5"
              >
                {FONT_SCALE_OPTIONS.map((opt, idx) => {
                  const selected = preferences.fontScale === opt.value;
                  return (
                    <button
                      key={opt.value}
                      ref={idx === 0 ? firstControlRef : undefined}
                      type="button"
                      onClick={() => handleSelectScale(opt.value)}
                      aria-pressed={selected}
                      aria-label={`Tamanho de texto ${opt.label} (${opt.description})`}
                      className={`min-h-[38px] px-2 py-1.5 rounded-lg border text-[13px] font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2B5FAE] text-white border-[#1F4687]'
                          : 'bg-[#EEF3FA] text-[#1B2A41] border-[#A9BDD8] hover:bg-[#DDE8F6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Alternadores visuais e sensoriais */}
            <div className="space-y-2.5">
              {/* Alto contraste */}
              <button
                type="button"
                role="switch"
                aria-checked={preferences.highContrast}
                onClick={handleToggleContrast}
                className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  preferences.highContrast
                    ? 'bg-[#D6E4F7] border-[#2B5FAE] text-[#1B2A41]'
                    : 'bg-[#EEF3FA] border-[#C5D3E6] text-[#1B2A41] hover:bg-[#DDE8F6]/70'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Contrast className="w-4 h-4 text-[#1F4687] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#1B2A41]">
                      Alto contraste
                    </div>
                    <div className="text-[12px] text-[#465A78]">
                      Reforça textos, bordas e botões
                    </div>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                    preferences.highContrast
                      ? 'bg-[#1F4687] text-white border-[#1F4687]'
                      : 'bg-white text-[#465A78] border-[#A9BDD8]'
                  }`}
                >
                  {preferences.highContrast ? 'Ativo' : 'Inativo'}
                </span>
              </button>

              {/* Paleta para daltonismo */}
              <button
                type="button"
                role="switch"
                aria-checked={preferences.colorBlindPalette}
                onClick={handleToggleColorBlind}
                className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  preferences.colorBlindPalette
                    ? 'bg-[#D6E4F7] border-[#2B5FAE] text-[#1B2A41]'
                    : 'bg-[#EEF3FA] border-[#C5D3E6] text-[#1B2A41] hover:bg-[#DDE8F6]/70'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Palette className="w-4 h-4 text-[#1F4687] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#1B2A41]">
                      Paleta para daltonismo
                    </div>
                    <div className="text-[12px] text-[#465A78]">
                      Cores seguras para estados clínicos
                    </div>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                    preferences.colorBlindPalette
                      ? 'bg-[#1F4687] text-white border-[#1F4687]'
                      : 'bg-white text-[#465A78] border-[#A9BDD8]'
                  }`}
                >
                  {preferences.colorBlindPalette ? 'Ativo' : 'Inativo'}
                </span>
              </button>

              {/* Redução de estímulos */}
              <button
                type="button"
                role="switch"
                aria-checked={preferences.reducedMotion}
                onClick={handleToggleReducedMotion}
                className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  preferences.reducedMotion
                    ? 'bg-[#D6E4F7] border-[#2B5FAE] text-[#1B2A41]'
                    : 'bg-[#EEF3FA] border-[#C5D3E6] text-[#1B2A41] hover:bg-[#DDE8F6]/70'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Sparkles className="w-4 h-4 text-[#1F4687] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#1B2A41]">
                      Redução de estímulos
                    </div>
                    <div className="text-[12px] text-[#465A78]">
                      {systemReducedMotion && !preferences.reducedMotion
                        ? 'Ativa pela preferência do sistema operacional'
                        : 'Minimiza animações e transições'}
                    </div>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                    preferences.reducedMotion || systemReducedMotion
                      ? 'bg-[#1F4687] text-white border-[#1F4687]'
                      : 'bg-white text-[#465A78] border-[#A9BDD8]'
                  }`}
                >
                  {preferences.reducedMotion
                    ? 'Ativo'
                    : systemReducedMotion
                    ? 'Sistema'
                    : 'Inativo'}
                </span>
              </button>
            </div>

            {/* Restaurar padrões */}
            <div className="pt-2 border-t border-[#C5D3E6] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="w-full min-h-[38px] px-3 py-2 rounded-lg border border-[#A9BDD8] bg-white hover:bg-[#EEF3FA] text-[#1F4687] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Restaurar padrões</span>
              </button>
            </div>

            <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
              {liveAnnouncement}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
