import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribe = (notify: () => void) => {
  const media = window.matchMedia?.(QUERY);
  media?.addEventListener('change', notify);
  return () => media?.removeEventListener('change', notify);
};

const read = (): boolean => window.matchMedia?.(QUERY).matches ?? false;

/** Live `prefers-reduced-motion`: scenes then show only their end state. */
export const useReducedMotion = (): boolean =>
  useSyncExternalStore(subscribe, read, () => false);
