import type { SoundKind } from '../domain/models';
import { audioContext } from './audio';
import { customBuffer } from './custom-sounds';

type Note = { freq: number; at: number; len: number; type: OscillatorType };

/** Soft sine/triangle bells (pentatonic), told apart by shape, not by harshness. */
const NOTES: Record<SoundKind, Note[]> = {
  create: [
    { freq: 523.25, at: 0, len: 0.28, type: 'sine' },
    { freq: 659.25, at: 0.09, len: 0.38, type: 'sine' },
  ],
  edit: [{ freq: 587.33, at: 0, len: 0.3, type: 'triangle' }],
  delete: [
    { freq: 440, at: 0, len: 0.28, type: 'sine' },
    { freq: 329.63, at: 0.1, len: 0.4, type: 'sine' },
  ],
  external: [
    { freq: 659.25, at: 0, len: 0.32, type: 'sine' },
    { freq: 783.99, at: 0.16, len: 0.32, type: 'sine' },
    { freq: 987.77, at: 0.32, len: 0.5, type: 'sine' },
  ],
};

const VOLUME = 0.07;
const ATTACK = 0.03;
const CUTOFF_HZ = 2200;

let master: AudioNode | null = null;

const context = audioContext;

/** Shared output: low-pass takes the edge off, compressor evens the level. */
const output = (audio: AudioContext): AudioNode => {
  if (master) return master;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = CUTOFF_HZ;
  const compressor = audio.createDynamicsCompressor();
  filter.connect(compressor);
  compressor.connect(audio.destination);
  master = filter;
  return filter;
};

/** Browsers start audio only after a user gesture: unlock on the first one. */
export const unlockOnGesture = (): (() => void) => {
  const unlock = () => void context()?.resume();
  const events = ['pointerdown', 'keydown'] as const;
  events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
  return () => events.forEach((e) => window.removeEventListener(e, unlock));
};

/** Plays the user's own sound for `kind`, else the built-in effect; silently does nothing while the browser still blocks audio. */
export const synthesize = (kind: SoundKind): void => {
  const audio = context();
  if (!audio || audio.state !== 'running') return;
  const out = output(audio);
  const custom = customBuffer(kind);
  if (custom) {
    const source = audio.createBufferSource();
    source.buffer = custom;
    source.connect(out);
    source.start();
    return;
  }
  const start = audio.currentTime;
  NOTES[kind].forEach(({ freq, at, len, type }) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start + at);
    gain.gain.exponentialRampToValueAtTime(VOLUME, start + at + ATTACK);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + at + len);
    osc.connect(gain).connect(out);
    osc.start(start + at);
    osc.stop(start + at + len + 0.02);
  });
};
