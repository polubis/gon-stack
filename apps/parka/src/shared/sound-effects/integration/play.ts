import {
  DICTATION_MODAL_PREFIX,
  OVERLAP_WINDOW_MS,
} from '../configuration/constraints';
import type { SoundKind } from '../domain/models';
import { readPrefs } from './prefs-store';
import { synthesize } from './synth';

const dictating = () =>
  new URLSearchParams(window.location.search)
    .getAll('modal')
    .some((id) => id.startsWith(DICTATION_MODAL_PREFIX));

let lastAt = Number.NEGATIVE_INFINITY;

/** True when another effect started within the last second: this one is dropped. */
const overlaps = (): boolean => {
  const now = Date.now();
  if (now - lastAt < OVERLAP_WINDOW_MS) return true;
  lastAt = now;
  return false;
};

/** Plays the effect for `kind` unless switched off, tab hidden, or another effect played within the last second. */
export const playEffect = (kind: SoundKind): void => {
  const prefs = readPrefs();
  if (!prefs.enabled || !prefs.kinds[kind]) return;
  if (!prefs.duringDictation && dictating()) return;
  if (document.visibilityState === 'hidden') return;
  if (overlaps()) return;
  synthesize(kind);
};

/** Settings preview: ignores the switches so the user can hear what they toggle. */
export const previewEffect = (kind: SoundKind): void => {
  lastAt = Date.now();
  synthesize(kind);
};
