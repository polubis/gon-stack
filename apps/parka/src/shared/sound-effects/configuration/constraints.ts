import type { SoundKind, SoundPrefs } from '../domain/models';

export const STORAGE_KEY = 'parka:sounds';

export const DEFAULT_PREFS: SoundPrefs = {
  enabled: true,
  kinds: { create: true, edit: true, delete: true, external: true },
  duringDictation: true,
};

export const SOUND_KINDS: { kind: SoundKind; label: string; hint: string }[] = [
  { kind: 'create', label: 'Dodawanie', hint: 'Wznosząca się dwutonowa nuta' },
  { kind: 'edit', label: 'Edycja', hint: 'Krótkie podwójne kliknięcie' },
  { kind: 'delete', label: 'Usuwanie', hint: 'Opadający niski ton' },
  {
    kind: 'external',
    label: 'Zmiany z zewnątrz (asystent)',
    hint: 'Trzy delikatne dzwonki',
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
