import { CUSTOM_DB_NAME } from '../configuration/constraints';
import type { CustomSound, SoundKind } from '../domain/models';

export type StoredSound = CustomSound & { data: ArrayBuffer };

const STORE = 'sounds';

/** Where indexedDB is blocked (some private modes) sounds last until reload. */
const memory = new Map<SoundKind, StoredSound>();

const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(CUSTOM_DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const run = async <T>(
  mode: IDBTransactionMode,
  act: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> => {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = act(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
};

const available = () => typeof indexedDB !== 'undefined';

export const readStoredSounds = async (): Promise<
  Partial<Record<SoundKind, StoredSound>>
> => {
  if (!available()) return Object.fromEntries(memory);
  const [keys, values] = await Promise.all([
    run('readonly', (s) => s.getAllKeys()),
    run('readonly', (s) => s.getAll()),
  ]);
  return Object.fromEntries(
    keys.map((key, i) => [key, values[i] as StoredSound]),
  );
};

export const writeStoredSound = async (
  kind: SoundKind,
  sound: StoredSound,
): Promise<void> => {
  if (!available()) {
    memory.set(kind, sound);
    return;
  }
  await run('readwrite', (s) => s.put(sound, kind));
};

export const deleteStoredSound = async (kind: SoundKind): Promise<void> => {
  if (!available()) {
    memory.delete(kind);
    return;
  }
  await run('readwrite', (s) => s.delete(kind));
};
