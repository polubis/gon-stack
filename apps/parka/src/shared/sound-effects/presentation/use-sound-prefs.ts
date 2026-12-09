import { useSyncExternalStore } from 'react';
import { DEFAULT_PREFS } from '../configuration/constraints';
import type { SoundKind, SoundPrefs } from '../domain/models';
import {
  readPrefs,
  subscribePrefs,
  writePrefs,
} from '../integration/prefs-store';

/** Sound preferences plus setters; saved per browser. */
export const useSoundPrefs = () => {
  const prefs = useSyncExternalStore(
    subscribePrefs,
    readPrefs,
    () => DEFAULT_PREFS,
  );
  const update = (patch: Partial<SoundPrefs>) =>
    writePrefs({ ...prefs, ...patch });
  return {
    prefs,
    setEnabled: (enabled: boolean) => update({ enabled }),
    setDuringDictation: (duringDictation: boolean) =>
      update({ duringDictation }),
    setKind: (kind: SoundKind, on: boolean) =>
      update({ kinds: { ...prefs.kinds, [kind]: on } }),
  };
};
