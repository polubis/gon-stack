import { beforeEach, describe, expect, test } from 'vitest';
import { defineStorage } from '../agreement.js';
import { getAgreement } from '../get-agreement.js';
import { seed, storage } from './support.js';

beforeEach(() => window.localStorage.clear());

describe('getAgreement', () => {
  test('always grants the necessary type', () => {
    expect(getAgreement('necessary', storage)).toBe(true);
  });

  test('denies optional types before any decision', () => {
    expect(getAgreement('performance', storage)).toBe(false);
  });

  test('reads a granted optional type after consent', () => {
    seed({ necessary: true, performance: true, marketing: false });

    expect(getAgreement('performance', storage)).toBe(true);
    expect(getAgreement('marketing', storage)).toBe(false);
  });

  test('ignores a decision older than the max age', () => {
    const old = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString();
    seed({ necessary: true, performance: true, marketing: true }, old);

    expect(getAgreement('performance', storage)).toBe(false);
  });

  test('ignores a decision stored under another version', () => {
    seed(
      { necessary: true, performance: true, marketing: true },
      new Date().toISOString(),
      2,
    );

    expect(getAgreement('performance', storage)).toBe(false);
  });

  test('ignores malformed storage', () => {
    window.localStorage.setItem(storage.key, '{nope');

    expect(getAgreement('performance', storage)).toBe(false);
  });

  test('rejects types the app does not use at compile time', () => {
    const reduced = defineStorage({
      key: 'x',
      version: 1,
      optional: ['performance'],
    });

    expect(getAgreement('performance', reduced)).toBe(false);
    // @ts-expect-error marketing is not part of this app's agreements
    expect(getAgreement('marketing', reduced)).toBe(false);
  });
});
