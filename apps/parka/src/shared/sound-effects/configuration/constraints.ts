import type { SoundKind, SoundPrefs } from '../domain/models';

export const STORAGE_KEY = 'parka:sounds';

export const DEFAULT_PREFS: SoundPrefs = {
  enabled: true,
  kinds: { create: true, edit: true, delete: true, external: true },
  duringDictation: true,
};

/** A custom sound stays small: it plays often and lives in the browser. */
export const MAX_CUSTOM_SOUND_BYTES = 256 * 1024;

export const CUSTOM_SOUND_EXTENSIONS = ['mp3', 'mp4', 'm4a'];

export const CUSTOM_SOUND_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'video/mp4',
];

/** `accept` value of the file picker. */
export const CUSTOM_SOUND_ACCEPT = [
  ...CUSTOM_SOUND_EXTENSIONS.map((e) => `.${e}`),
  ...CUSTOM_SOUND_MIME_TYPES,
].join(',');

export const CUSTOM_DB_NAME = 'parka-sounds';

export const SOUND_KINDS: { kind: SoundKind; label: string; hint: string }[] = [
  { kind: 'create', label: 'Dodawanie', hint: 'Miękka, wznosząca się nuta' },
  { kind: 'edit', label: 'Edycja', hint: 'Krótki, delikatny dźwięk' },
  { kind: 'delete', label: 'Usuwanie', hint: 'Miękki, opadający ton' },
  {
    kind: 'external',
    label: 'Zmiany z zewnątrz (asystent)',
    hint: 'Trzy spokojne dzwonki',
  },
];

/** Only these API areas hold user data; auth, push, settings, uploads and suggestions stay silent. */
export const DATA_API_PREFIXES = [
  '/api/expenses',
  '/api/categories',
  '/api/limits',
  '/api/recurring',
  '/api/time',
  '/api/knowledge',
  '/api/notifications',
];

/** Writes inside data areas that are not create/edit/delete of an element. */
export const SILENT_API_PATHS = [
  '/api/knowledge/progress',
  '/api/knowledge/demo',
  '/api/notifications/read-all',
];

/** Modal ids (URL `modal` param) that mean a voice dictation is open. */
export const DICTATION_MODAL_PREFIX = 'dictation:';

/** An effect starting within this window of the previous one is skipped, never layered. */
export const OVERLAP_WINDOW_MS = 1000;

/** How long a row that settled in view waits for the write sound to be ready. */
export const CUE_GRACE_MS = 1500;

/** How long a create/edit sound waits for a list row to flash before playing alone. */
export const CUE_FALLBACK_MS = 1500;

/** How long after a write a list mounting later still reveals the written row. */
export const WRITTEN_TTL_MS = 4000;

/** Writes this close together are one batch: all their rows are revealed. */
export const WRITTEN_BATCH_MS = 1500;
