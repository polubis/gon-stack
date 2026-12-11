import { useEffect, useSyncExternalStore } from 'react';
import {
  loadCustomSounds,
  readCustomSounds,
  subscribeCustomSounds,
  type CustomSoundsState,
} from '../integration/custom-sounds';

const SERVER: CustomSoundsState = { ready: false, sounds: {} };

/** Saved custom sounds per kind; `ready` once they are read from the browser. */
export const useCustomSounds = (): CustomSoundsState => {
  useEffect(() => {
    void loadCustomSounds();
  }, []);
  return useSyncExternalStore(
    subscribeCustomSounds,
    readCustomSounds,
    () => SERVER,
  );
};
