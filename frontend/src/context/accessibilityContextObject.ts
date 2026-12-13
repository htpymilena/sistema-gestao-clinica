import { createContext } from 'react';
import type { AccessibilityPreferences, FontScale } from '../utils/accessibility';

export interface AccessibilityContextValue {
  preferences: AccessibilityPreferences;
  systemReducedMotion: boolean;
  effectiveReducedMotion: boolean;
  setFontScale: (scale: FontScale) => void;
  toggleHighContrast: () => void;
  toggleColorBlindPalette: () => void;
  toggleReducedMotion: () => void;
  resetPreferences: () => void;
}

export const AccessibilityContext = createContext<AccessibilityContextValue | undefined>(undefined);
