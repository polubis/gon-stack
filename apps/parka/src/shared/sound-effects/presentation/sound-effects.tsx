import { useEffect } from 'react';
import { observeExternal, observeWrites } from '../integration/observers';
import { playEffect } from '../integration/play';
import { unlockOnGesture } from '../integration/synth';

/** Mount once in the shell: plays effects for data changes, no feature involved. */
export const SoundEffects = () => {
  useEffect(() => {
    const stops = [
      unlockOnGesture(),
      observeWrites(playEffect),
      observeExternal(playEffect),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);
  return null;
};
