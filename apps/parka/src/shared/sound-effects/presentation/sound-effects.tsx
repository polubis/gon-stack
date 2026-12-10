import { useEffect } from 'react';
import { queueEffect } from '../integration/cue';
import { observeExternal, observeWrites } from '../integration/observers';
import { playEffect } from '../integration/play';
import { unlockOnGesture } from '../integration/synth';

/** Mount once in the shell: plays effects for data changes, no feature involved. */
export const SoundEffects = () => {
  useEffect(() => {
    const stops = [
      unlockOnGesture(),
      observeWrites(queueEffect),
      observeExternal(playEffect),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);
  return null;
};
