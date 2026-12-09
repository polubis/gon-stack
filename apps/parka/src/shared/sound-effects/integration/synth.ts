import type { SoundKind } from '../domain/models';

type Note = { freq: number; at: number; len: number; type: OscillatorType };

/** Each kind has its own timbre and shape so they are told apart by ear. */
const NOTES: Record<SoundKind, Note[]> = {
  create: [
    { freq: 523.25, at: 0, len: 0.12, type: 'sine' },
    { freq: 783.99, at: 0.1, len: 0.2, type: 'sine' },
  ],
  edit: [
    { freq: 659.25, at: 0, len: 0.05, type: 'square' },
    { freq: 659.25, at: 0.08, len: 0.05, type: 'square' },
  ],
  delete: [
    { freq: 330, at: 0, len: 0.14, type: 'sawtooth' },
    { freq: 196, at: 0.12, len: 0.24, type: 'sawtooth' },
  ],
  external: [
    { freq: 987.77, at: 0, len: 0.14, type: 'triangle' },
    { freq: 1174.66, at: 0.14, len: 0.14, type: 'triangle' },
    { freq: 1479.98, at: 0.28, len: 0.22, type: 'triangle' },
  ],
};

const VOLUME = 0.08;

let ctx: AudioContext | null = null;

const context = (): AudioContext | null => {
  if (typeof AudioContext === 'undefined') return null;
  ctx ??= new AudioContext();
  return ctx;
};

/** Browsers start audio only after a user gesture: unlock on the first one. */
export const unlockOnGesture = (): (() => void) => {
  const unlock = () => void context()?.resume();
  const events = ['pointerdown', 'keydown'] as const;
  events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
  return () => events.forEach((e) => window.removeEventListener(e, unlock));
};

/** Plays the effect; silently does nothing while the browser still blocks audio. */
export const synthesize = (kind: SoundKind): void => {
  const audio = context();
  if (!audio || audio.state !== 'running') return;
  const start = audio.currentTime;
  NOTES[kind].forEach(({ freq, at, len, type }) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start + at);
    gain.gain.exponentialRampToValueAtTime(VOLUME, start + at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + at + len);
    osc.connect(gain).connect(audio.destination);
    osc.start(start + at);
    osc.stop(start + at + len + 0.02);
  });
};
