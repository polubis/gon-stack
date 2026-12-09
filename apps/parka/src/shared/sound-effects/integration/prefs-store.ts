import { DEFAULT_PREFS, STORAGE_KEY } from '../configuration/constraints';
import type { SoundPrefs } from '../domain/models';

const listeners = new Set<() => void>();
let cache: { raw: string | null; prefs: SoundPrefs } | null = null;

const parse = (raw: string | null): SoundPrefs => {
  if (!raw) return DEFAULT_PREFS;
  try {
    const saved = JSON.parse(raw) as Partial<SoundPrefs>;
    return {
      enabled: saved.enabled ?? DEFAULT_PREFS.enabled,
      duringDictation: saved.duringDictation ?? DEFAULT_PREFS.duringDictation,
      kinds: { ...DEFAULT_PREFS.kinds, ...saved.kinds },
    };
  } catch {
    return DEFAULT_PREFS;
  }
};

/** Saved preferences (stable reference until they change); defaults when none or storage is broken. */
export const readPrefs = (): SoundPrefs => {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: defaults.
  }
  if (cache?.raw !== raw) cache = { raw, prefs: parse(raw) };
  return cache.prefs;
};

export const writePrefs = (prefs: SoundPrefs): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage unavailable: lasts only until reload.
    cache = { raw: null, prefs };
  }
  listeners.forEach((l) => l());
};

export const subscribePrefs = (listener: () => void): (() => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};
