import { useState, useEffect } from 'react';

/**
 * Observa se a largura da janela está abaixo do ponto de quebra informado
 * (inclusive quando a ampliação nativa do navegador reduz a largura útil em CSS px).
 */
export function useIsCompactViewport(maxWidthPx: number = 1023): boolean {
  const query = `(max-width: ${maxWidthPx}px)`;

  const [isCompact, setIsCompact] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const mediaQuery = window.matchMedia(query);
    const update = () => setIsCompact(mediaQuery.matches);
    update();

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', update);
      return () => mediaQuery.removeEventListener('change', update);
    }
    return undefined;
  }, [query]);

  return isCompact;
}
