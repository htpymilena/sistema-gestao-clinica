export type FontScale = 100 | 125 | 150 | 200;

export interface AccessibilityPreferences {
  fontScale: FontScale;
  highContrast: boolean;
  colorBlindPalette: boolean;
  reducedMotion: boolean;
}

export const ACCESSIBILITY_STORAGE_KEY = 'clinica_acessibilidade_prefs';

export const FONT_SCALE_OPTIONS: ReadonlyArray<{
  value: FontScale;
  label: string;
  description: string;
}> = [
  { value: 100, label: '100%', description: 'Padrão' },
  { value: 125, label: '125%', description: 'Médio' },
  { value: 150, label: '150%', description: 'Grande' },
  { value: 200, label: '200%', description: 'Extragrande' },
];

export const DEFAULT_ACCESSIBILITY_PREFERENCES: Readonly<AccessibilityPreferences> = Object.freeze({
  fontScale: 100,
  highContrast: false,
  colorBlindPalette: false,
  reducedMotion: false,
});

const VALID_SCALES = new Set<number>([100, 125, 150, 200]);

/**
 * Valida e normaliza um objeto arbitrário para conter exclusivamente as quatro
 * preferências de acessibilidade tipadas, descartando campos desconhecidos ou inválidos.
 */
export function validateAccessibilityPreferences(raw: unknown): AccessibilityPreferences {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_ACCESSIBILITY_PREFERENCES };
  }

  const record = raw as Record<string, unknown>;
  const rawScale = typeof record.fontScale === 'number' ? record.fontScale : Number(record.fontScale);
  const fontScale: FontScale = VALID_SCALES.has(rawScale) ? (rawScale as FontScale) : 100;

  return {
    fontScale,
    highContrast: typeof record.highContrast === 'boolean' ? record.highContrast : false,
    colorBlindPalette: typeof record.colorBlindPalette === 'boolean' ? record.colorBlindPalette : false,
    reducedMotion: typeof record.reducedMotion === 'boolean' ? record.reducedMotion : false,
  };
}

function getSafeStorage(storage?: Pick<Storage, 'getItem' | 'setItem'> | null): Pick<Storage, 'getItem' | 'setItem'> | null {
  if (storage !== undefined) {
    return storage;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Lê as preferências de acessibilidade do armazenamento local com fallback seguro
 * para os valores padrão caso o armazenamento esteja indisponível ou corrompido.
 */
export function loadAccessibilityPreferences(
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
): AccessibilityPreferences {
  const targetStorage = getSafeStorage(storage);
  if (!targetStorage) {
    return { ...DEFAULT_ACCESSIBILITY_PREFERENCES };
  }

  try {
    const raw = targetStorage.getItem(ACCESSIBILITY_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_ACCESSIBILITY_PREFERENCES };
    }
    const parsed: unknown = JSON.parse(raw);
    return validateAccessibilityPreferences(parsed);
  } catch {
    return { ...DEFAULT_ACCESSIBILITY_PREFERENCES };
  }
}

/**
 * Persiste exclusivamente as quatro preferências de acessibilidade no localStorage,
 * ignorando falhas de cota ou restrição de privacidade do navegador.
 */
export function saveAccessibilityPreferences(
  prefs: AccessibilityPreferences,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
): boolean {
  const sanitized = validateAccessibilityPreferences(prefs);
  const targetStorage = getSafeStorage(storage);
  if (!targetStorage) {
    return false;
  }

  try {
    targetStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(sanitized));
    return true;
  } catch {
    return false;
  }
}

/**
 * Aplica os atributos de acessibilidade no elemento raiz da interface (por padrão, <html>).
 */
export function applyAccessibilityAttributes(
  prefs: AccessibilityPreferences,
  target?: HTMLElement | null
): void {
  const element =
    target !== undefined
      ? target
      : typeof document !== 'undefined'
      ? document.documentElement
      : null;

  if (!element) {
    return;
  }

  const sanitized = validateAccessibilityPreferences(prefs);
  element.setAttribute('data-a11y-scale', String(sanitized.fontScale));
  element.setAttribute('data-a11y-contrast', String(sanitized.highContrast));
  element.setAttribute('data-a11y-colorblind', String(sanitized.colorBlindPalette));
  element.setAttribute('data-a11y-reduced-motion', String(sanitized.reducedMotion));
}

export function getSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
