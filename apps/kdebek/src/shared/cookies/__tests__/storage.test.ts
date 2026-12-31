import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CONSENT_MAX_AGE_MS, CONSENT_VERSION } from '../core/consent';
import { readConsent, writeConsent } from '../integration/storage';

const STORAGE_KEY = 'kdebek:cookie-consent';

const store = (record: object) =>
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));

describe('Stored cookie consent', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('has no consent for a first-time visitor', () => {
    expect(readConsent()).toBeNull();
  });

  it('remembers choice made by the visitor', () => {
    writeConsent({ necessary: true, performance: true });

    expect(readConsent()).toEqual({
      version: CONSENT_VERSION,
      preferences: { necessary: true, performance: true },
      updatedAt: '2026-06-01T10:00:00.000Z',
    });
  });

  it('keeps only the latest choice', () => {
    writeConsent({ necessary: true, performance: true });
    writeConsent({ necessary: true, performance: false });

    expect(readConsent()?.preferences.performance).toBe(false);
  });

  it('asks again after consent texts changed', () => {
    store({
      version: CONSENT_VERSION - 1,
      preferences: { necessary: true, performance: true },
      updatedAt: new Date().toISOString(),
    });

    expect(readConsent()).toBeNull();
  });

  it('asks again after a year', () => {
    writeConsent({ necessary: true, performance: true });

    vi.advanceTimersByTime(CONSENT_MAX_AGE_MS + 1);

    expect(readConsent()).toBeNull();
  });

  it('asks again when stored value is corrupted', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');

    expect(readConsent()).toBeNull();
  });

  it.each(['null', '[]', '"yes"', '{}'])(
    'asks again when %s was stored instead of a choice',
    (stored) => {
      window.localStorage.setItem(STORAGE_KEY, stored);

      expect(readConsent()).toBeNull();
    },
  );

  it('asks again when the stored date is unreadable', () => {
    store({
      version: CONSENT_VERSION,
      preferences: { necessary: true, performance: true },
      updatedAt: 'yesterday-ish',
    });

    expect(readConsent()).toBeNull();
  });

  it('asks again when storage cannot be read', () => {
    writeConsent({ necessary: true, performance: true });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(readConsent()).toBeNull();
  });

  it('does not break the page when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(() =>
      writeConsent({ necessary: true, performance: true }),
    ).not.toThrow();
    expect(readConsent()).toBeNull();
  });
});
