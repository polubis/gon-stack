import {
  afterEach,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from 'vitest';

import {
  CONSENT_MAX_AGE_MS,
  CONSENT_VERSION,
  acceptAllPreferences,
  createConsentRecord,
  defaultPreferences,
  isConsentExpired,
  toggleCategoryPreference,
  categoryOrder,
} from '../core/consent';
import type { ConsentPreferences, ConsentRecord } from '../domain/models';

describe('Cookie consent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows only necessary cookies by default', () => {
    expect(defaultPreferences).toEqual({ necessary: true, performance: false });
  });

  it('offers a choice for every stored category, necessary first', () => {
    expect(categoryOrder).toEqual(Object.keys(defaultPreferences));
    expect(categoryOrder[0]).toBe('necessary');
  });

  it('accepts only known categories and always-on necessary ones', () => {
    expectTypeOf(
      toggleCategoryPreference,
    ).returns.toEqualTypeOf<ConsentPreferences>();
    expectTypeOf(createConsentRecord).returns.toEqualTypeOf<ConsentRecord>();
    expectTypeOf(toggleCategoryPreference)
      .parameter(1)
      .toEqualTypeOf<keyof ConsentPreferences>();
  });

  it('allows every category when visitor accepts all', () => {
    expect(acceptAllPreferences()).toEqual({
      necessary: true,
      performance: true,
    });
  });

  it('turns performance cookies on and off with a toggle', () => {
    const on = toggleCategoryPreference(defaultPreferences, 'performance');
    const off = toggleCategoryPreference(on, 'performance');

    expect(on.performance).toBe(true);
    expect(off.performance).toBe(false);
  });

  it('keeps necessary cookies on when visitor tries to toggle them', () => {
    const result = toggleCategoryPreference(defaultPreferences, 'necessary');

    expect(result).toEqual({ necessary: true, performance: false });
  });

  it('does not change given preferences when toggling', () => {
    const before = { ...defaultPreferences };

    toggleCategoryPreference(defaultPreferences, 'performance');

    expect(defaultPreferences).toEqual(before);
  });

  it('stamps a new record with current version and time', () => {
    const record = createConsentRecord(acceptAllPreferences());

    expect(record).toEqual({
      version: CONSENT_VERSION,
      preferences: { necessary: true, performance: true },
      updatedAt: '2026-06-01T10:00:00.000Z',
    });
  });

  it('keeps a fresh consent valid', () => {
    const record = createConsentRecord(defaultPreferences);

    expect(isConsentExpired(record)).toBe(false);
  });

  it('keeps consent valid exactly at the max age', () => {
    const record = createConsentRecord(defaultPreferences);

    vi.advanceTimersByTime(CONSENT_MAX_AGE_MS);

    expect(isConsentExpired(record)).toBe(false);
  });

  it('expires consent older than a year', () => {
    const record = createConsentRecord(defaultPreferences);

    vi.advanceTimersByTime(CONSENT_MAX_AGE_MS + 1);

    expect(isConsentExpired(record)).toBe(true);
  });

  it('expires consent with an unreadable date', () => {
    const record = { ...createConsentRecord(defaultPreferences) };
    record.updatedAt = 'yesterday-ish';

    expect(isConsentExpired(record)).toBe(true);
  });
});
