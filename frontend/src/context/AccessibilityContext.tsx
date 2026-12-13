import React, { useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  loadAccessibilityPreferences,
  saveAccessibilityPreferences,
  applyAccessibilityAttributes,
  getSystemReducedMotion,
  type AccessibilityPreferences,
  type FontScale,
} from '../utils/accessibility';
import { AccessibilityContext } from './accessibilityContextObject';

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(() => {
    const initial = loadAccessibilityPreferences();
    applyAccessibilityAttributes(initial);
    return initial;
  });

  const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(() =>
    getSystemReducedMotion()
  );

  useEffect(() => {
    applyAccessibilityAttributes(preferences);
    saveAccessibilityPreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemReducedMotion(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    return undefined;
  }, []);

  const setFontScale = useCallback((fontScale: FontScale) => {
    setPreferences((prev) => ({ ...prev, fontScale }));
  }, []);

  const toggleHighContrast = useCallback(() => {
    setPreferences((prev) => ({ ...prev, highContrast: !prev.highContrast }));
  }, []);

  const toggleColorBlindPalette = useCallback(() => {
    setPreferences((prev) => ({ ...prev, colorBlindPalette: !prev.colorBlindPalette }));
  }, []);

  const toggleReducedMotion = useCallback(() => {
    setPreferences((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_ACCESSIBILITY_PREFERENCES });
  }, []);

  const effectiveReducedMotion = preferences.reducedMotion || systemReducedMotion;

  return (
    <AccessibilityContext.Provider
      value={{
        preferences,
        systemReducedMotion,
        effectiveReducedMotion,
        setFontScale,
        toggleHighContrast,
        toggleColorBlindPalette,
        toggleReducedMotion,
        resetPreferences,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};
