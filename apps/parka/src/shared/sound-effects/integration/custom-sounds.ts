import type {
  CustomSound,
  CustomSoundError,
  SoundKind,
} from '../domain/models';
import { validateSoundFile } from '../domain/validate';
import { audioContext } from './audio';
import {
  deleteStoredSound,
  readStoredSounds,
  writeStoredSound,
} from './custom-store';

export type CustomSounds = Partial<Record<SoundKind, CustomSound>>;
export type CustomSoundsState = { ready: boolean; sounds: CustomSounds };

/** Why an upload or removal failed; `code` is the validation/storage reason. */
export class CustomSoundFailure extends Error {
  constructor(readonly code: CustomSoundError) {
    super(code);
  }
}

const listeners = new Set<() => void>();
const buffers = new Map<SoundKind, AudioBuffer>();
let state: CustomSoundsState = { ready: false, sounds: {} };
let loading: Promise<void> | null = null;

const set = (next: CustomSoundsState) => {
  state = next;
  listeners.forEach((l) => l());
};

const withSound = (kind: SoundKind, sound: CustomSound | null) => {
  const { [kind]: _old, ...rest } = state.sounds;
  set({ ready: true, sounds: sound ? { ...rest, [kind]: sound } : rest });
};

const decode = async (data: ArrayBuffer): Promise<AudioBuffer> => {
  const audio = audioContext();
  if (!audio) throw new CustomSoundFailure('decode');
  try {
    // decodeAudioData detaches its input: hand it a copy.
    return await audio.decodeAudioData(data.slice(0));
  } catch {
    throw new CustomSoundFailure('decode');
  }
};

export const subscribeCustomSounds = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const readCustomSounds = (): CustomSoundsState => state;

/** The decoded custom sound for `kind`, when one is set. */
export const customBuffer = (kind: SoundKind): AudioBuffer | undefined =>
  buffers.get(kind);

/** Loads the saved sounds once; an unreadable one falls back to the default. */
export const loadCustomSounds = (): Promise<void> => {
  loading ??= (async () => {
    const sounds: CustomSounds = {};
    try {
      const stored = await readStoredSounds();
      for (const [kind, item] of Object.entries(stored) as [
        SoundKind,
        NonNullable<(typeof stored)[SoundKind]>,
      ][]) {
        try {
          buffers.set(kind, await decode(item.data));
          sounds[kind] = { name: item.name, size: item.size };
        } catch {
          // Undecodable file: the default sound plays.
        }
      }
    } catch {
      // Storage unreadable: defaults only.
    }
    set({ ready: true, sounds });
  })();
  return loading;
};

/** Validates, applies at once, then saves; a failed save rolls the change back. */
export const setCustomSound = async (
  kind: SoundKind,
  file: File,
): Promise<void> => {
  const invalid = validateSoundFile(file);
  if (invalid) throw new CustomSoundFailure(invalid);
  const data = await file.arrayBuffer();
  const buffer = await decode(data);
  const previous = {
    sound: state.sounds[kind] ?? null,
    buffer: buffers.get(kind),
  };
  const sound = { name: file.name, size: file.size };
  buffers.set(kind, buffer);
  withSound(kind, sound);
  try {
    await writeStoredSound(kind, { ...sound, data });
  } catch {
    if (previous.buffer) buffers.set(kind, previous.buffer);
    else buffers.delete(kind);
    withSound(kind, previous.sound);
    throw new CustomSoundFailure('storage');
  }
};

/** Back to the default sound at once; a failed delete restores the file. */
export const clearCustomSound = async (kind: SoundKind): Promise<void> => {
  const sound = state.sounds[kind];
  const buffer = buffers.get(kind);
  if (!sound) return;
  buffers.delete(kind);
  withSound(kind, null);
  try {
    await deleteStoredSound(kind);
  } catch {
    if (buffer) buffers.set(kind, buffer);
    withSound(kind, sound);
    throw new CustomSoundFailure('storage');
  }
};
