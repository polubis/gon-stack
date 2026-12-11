/** What happened to data: made, changed, removed here, or changed from outside (assistant). */
export type SoundKind = 'create' | 'edit' | 'delete' | 'external';

export type SoundPrefs = {
  /** Master switch: off silences everything. */
  enabled: boolean;
  kinds: Record<SoundKind, boolean>;
  /** Whether effects may play while a voice dictation is open. */
  duringDictation: boolean;
};

/** A user-uploaded sound that replaces the built-in one for a kind. */
export type CustomSound = { name: string; size: number };

export type CustomSoundError = 'type' | 'size' | 'empty' | 'decode' | 'storage';
