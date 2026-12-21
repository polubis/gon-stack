export type AgreementType =
  'necessary' | 'performance' | 'functional' | 'marketing';

export type OptionalAgreementType = Exclude<AgreementType, 'necessary'>;

export type Agreements<T extends AgreementType = AgreementType> = Record<
  T,
  boolean
>;

export type StorageConfig<T extends AgreementType = AgreementType> = {
  key: string;
  version: number;
  maxAgeMs: number;
  /** Canonical order: necessary first, then the optional types in use. */
  types: readonly T[];
};

export type ConsentRecord<T extends AgreementType = AgreementType> = {
  version: number;
  preferences: Agreements<T>;
  updatedAt: string;
};

const canonicalOrder: readonly AgreementType[] = [
  'necessary',
  'performance',
  'functional',
  'marketing',
];

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Declares which agreement types an app uses (any subset of the optional
 * three; `necessary` is always present) and where the decision is stored.
 */
export const defineStorage = <
  const O extends OptionalAgreementType = never,
>(config: {
  key: string;
  version: number;
  maxAgeMs?: number;
  optional?: readonly O[];
}): StorageConfig<'necessary' | O> => ({
  key: config.key,
  version: config.version,
  maxAgeMs: config.maxAgeMs ?? YEAR_MS,
  types: canonicalOrder.filter(
    (type): type is 'necessary' | O =>
      type === 'necessary' || (config.optional ?? []).some((o) => o === type),
  ),
});

export const rejectedAgreements = <T extends AgreementType>(
  types: readonly T[],
): Agreements<T> =>
  Object.fromEntries(
    types.map((type) => [type, type === 'necessary']),
  ) as Agreements<T>;

export const grantedAgreements = <T extends AgreementType>(
  types: readonly T[],
): Agreements<T> =>
  Object.fromEntries(types.map((type) => [type, true])) as Agreements<T>;

export const readRecord = <T extends AgreementType>(
  storage: StorageConfig<T>,
): ConsentRecord<T> | null => {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(storage.key);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as ConsentRecord<T>;
    if (parsed.version !== storage.version) return null;

    const updatedAt = Date.parse(parsed.updatedAt);
    if (Number.isNaN(updatedAt) || Date.now() - updatedAt > storage.maxAgeMs)
      return null;

    const valid = storage.types.every(
      (type) => typeof parsed.preferences[type] === 'boolean',
    );
    if (!valid) return null;

    return {
      ...parsed,
      preferences: { ...parsed.preferences, necessary: true },
    };
  } catch {
    return null;
  }
};

export const writeRecord = <T extends AgreementType>(
  storage: StorageConfig<T>,
  preferences: Agreements<T>,
): void => {
  const record: ConsentRecord<T> = {
    version: storage.version,
    preferences,
    updatedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(storage.key, JSON.stringify(record));
  } catch {
    // Storage may be unavailable (private mode / blocked): consent is then simply not persisted.
  }
};
