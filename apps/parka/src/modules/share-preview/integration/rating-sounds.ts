import { audioContext } from '@/shared/sound-effects/integration/audio';
import { readPrefs } from '@/shared/sound-effects/integration/prefs-store';
import type { RatingCategory } from '../domain/rating';

/**
 * Sound of the rating reactions, ported from the article rating of 4markdown:
 * sine partials through a low-pass, with a generated reverb. Silent when the
 * app sounds are switched off or the browser has no audio.
 */

type Preset = {
  fundamental: number;
  partials: { ratio: number; gain: number }[];
  attack: number;
  release: number;
  toneLevel: number;
  filterCutoff: number;
  reverbSend: number;
};

const PRESETS: Record<RatingCategory, Preset> = {
  perfect: {
    fundamental: 659.25,
    partials: [
      { ratio: 1, gain: 1 },
      { ratio: 2, gain: 0.18 },
      { ratio: 3, gain: 0.05 },
    ],
    attack: 0.025,
    release: 1.6,
    toneLevel: 0.16,
    filterCutoff: 4200,
    reverbSend: 0.45,
  },
  good: {
    fundamental: 523.25,
    partials: [
      { ratio: 1, gain: 1 },
      { ratio: 2, gain: 0.16 },
      { ratio: 3, gain: 0.04 },
    ],
    attack: 0.025,
    release: 1.4,
    toneLevel: 0.16,
    filterCutoff: 3600,
    reverbSend: 0.42,
  },
  decent: {
    fundamental: 392,
    partials: [
      { ratio: 1, gain: 1 },
      { ratio: 2, gain: 0.14 },
      { ratio: 3, gain: 0.03 },
    ],
    attack: 0.03,
    release: 1.3,
    toneLevel: 0.17,
    filterCutoff: 2800,
    reverbSend: 0.4,
  },
  bad: {
    fundamental: 261.63,
    partials: [
      { ratio: 1, gain: 1 },
      { ratio: 2, gain: 0.12 },
    ],
    attack: 0.035,
    release: 1.5,
    toneLevel: 0.19,
    filterCutoff: 2000,
    reverbSend: 0.42,
  },
  ugly: {
    fundamental: 174.61,
    partials: [
      { ratio: 1, gain: 1 },
      { ratio: 2, gain: 0.1 },
    ],
    attack: 0.045,
    release: 1.8,
    toneLevel: 0.21,
    filterCutoff: 1300,
    reverbSend: 0.45,
  },
};

/** Submit runs up the scale and lands on the picked one. */
const SWEEP: readonly RatingCategory[] = [
  'ugly',
  'bad',
  'decent',
  'good',
  'perfect',
];
const SWEEP_STEP_MS = 70;
const SWEEP_LAND_MS = 90;

let reverb: ConvolverNode | null = null;

const liveContext = (): AudioContext | null => {
  if (!readPrefs().enabled) return null;
  const ctx = audioContext();
  if (ctx?.state === 'suspended') void ctx.resume();
  return ctx;
};

const reverbOf = (ctx: AudioContext): ConvolverNode => {
  if (reverb) return reverb;
  const length = Math.floor(ctx.sampleRate * 1.6);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++)
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  reverb = ctx.createConvolver();
  reverb.buffer = impulse;
  reverb.connect(ctx.destination);
  return reverb;
};

const playPreset = (preset: Preset): void => {
  const ctx = liveContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const end = now + preset.attack + preset.release;

  const wet = ctx.createGain();
  wet.gain.setValueAtTime(preset.reverbSend, now);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.Q.setValueAtTime(0.7, now);
  lowpass.frequency.setValueAtTime(preset.filterCutoff, now);
  lowpass.frequency.exponentialRampToValueAtTime(
    Math.max(preset.filterCutoff * 0.4, 400),
    end,
  );

  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(0, now);
  envelope.gain.linearRampToValueAtTime(preset.toneLevel, now + preset.attack);
  envelope.gain.exponentialRampToValueAtTime(0.0001, end);

  lowpass.connect(envelope);
  envelope.connect(ctx.destination);
  envelope.connect(wet);
  wet.connect(reverbOf(ctx));

  preset.partials.forEach((partial, index) => {
    const oscillator = ctx.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(
      preset.fundamental * partial.ratio,
      now,
    );

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(
      partial.gain,
      now + preset.attack + index * 0.005,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + preset.release * (1 - index * 0.12),
    );

    oscillator.connect(gain);
    gain.connect(lowpass);
    oscillator.start(now);
    oscillator.stop(end + 0.05);
  });
};

export const playRateSound = (category: RatingCategory): void =>
  playPreset(PRESETS[category]);

export const playRateSubmit = (picked: RatingCategory): void => {
  const sweep = SWEEP.filter((category) => category !== picked);
  sweep.forEach((category, i) => {
    setTimeout(() => playRateSound(category), i * SWEEP_STEP_MS);
  });
  setTimeout(
    () => playRateSound(picked),
    sweep.length * SWEEP_STEP_MS + SWEEP_LAND_MS,
  );
};

/** Opening the picker is the user gesture that lets the browser play. */
export const primeAudio = (): void => {
  const ctx = liveContext();
  if (ctx) reverbOf(ctx);
};
