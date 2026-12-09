import { DICTATION_MODAL_PREFIX } from '../configuration/constraints';
import type { SoundKind } from '../domain/models';
import { readPrefs } from './prefs-store';
import { synthesize } from './synth';

const dictating = () =>
  new URLSearchParams(window.location.search)
    .getAll('modal')
    .some((id) => id.startsWith(DICTATION_MODAL_PREFIX));

/** Plays the effect for `kind` unless the user switched it (or all, or dictation sounds) off. */
export const playEffect = (kind: SoundKind): void => {
  const prefs = readPrefs();
  if (!prefs.enabled || !prefs.kinds[kind]) return;
  if (!prefs.duringDictation && dictating()) return;
  synthesize(kind);
};

/** Settings preview: ignores the switches so the user can hear what they toggle. */
export const previewEffect = synthesize;
