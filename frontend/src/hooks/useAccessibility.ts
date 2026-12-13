import { useContext } from 'react';
import {
  AccessibilityContext,
  type AccessibilityContextValue,
} from '../context/accessibilityContextObject';

export function useAccessibility(): AccessibilityContextValue {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility deve ser utilizado dentro de um AccessibilityProvider');
  }
  return context;
}
