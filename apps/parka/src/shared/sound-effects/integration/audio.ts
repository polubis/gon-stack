let ctx: AudioContext | null = null;

/** The one shared audio context; null where the browser has none. */
export const audioContext = (): AudioContext | null => {
  if (typeof AudioContext === 'undefined') return null;
  ctx ??= new AudioContext();
  return ctx;
};
