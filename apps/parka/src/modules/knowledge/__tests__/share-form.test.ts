import { describe, expect, it } from 'vitest';
import {
  hasErrors,
  tomorrowNoon,
  toLocalInput,
  validateShare,
  type ShareForm,
} from '../domain/share-form';
import { shareFromInput, type Share, type ShareInput } from '../domain/shares';

const NOW = new Date('2026-12-10T10:00:00').getTime();

const form = (overrides: Partial<ShareForm> = {}): ShareForm => ({
  name: 'Kurs',
  slug: '',
  settingPassword: false,
  password: '',
  limitTime: false,
  expires: '',
  savedExpires: null,
  limitViews: false,
  maxViews: 10,
  picked: 1,
  ...overrides,
});

describe('share form rules', () => {
  it('accepts a named link with something picked and no limits', () => {
    expect(hasErrors(validateShare(form(), NOW))).toBe(false);
  });

  it('asks for a name and for something to share', () => {
    const errors = validateShare(form({ name: '', picked: 0 }), NOW);

    expect(errors.name).not.toBeNull();
    expect(errors.tree).not.toBeNull();
  });

  it('refuses an address that cannot be one and allows an empty one', () => {
    expect(validateShare(form({ slug: 'Zły Adres' }), NOW).slug).not.toBeNull();
    expect(validateShare(form({ slug: 'kurs-sql' }), NOW).slug).toBeNull();
    expect(validateShare(form({ slug: '' }), NOW).slug).toBeNull();
  });

  it('judges a password only when one is being set', () => {
    expect(validateShare(form({ password: 'x' }), NOW).password).toBeNull();
    expect(
      validateShare(form({ settingPassword: true, password: 'x' }), NOW)
        .password,
    ).not.toBeNull();
    expect(
      validateShare(form({ settingPassword: true, password: 'dluuuugie' }), NOW)
        .password,
    ).toBeNull();
  });

  it('refuses a password over the byte limit even when few characters', () => {
    const wide = 'ż'.repeat(40);

    expect(
      validateShare(form({ settingPassword: true, password: wide }), NOW)
        .password,
    ).not.toBeNull();
  });

  it('wants a time limit in the future, but keeps the one the link already had', () => {
    const past = '2026-12-01T12:00';
    const future = '2026-12-20T12:00';

    expect(
      validateShare(form({ limitTime: true, expires: past }), NOW).expires,
    ).not.toBeNull();
    expect(
      validateShare(form({ limitTime: true, expires: future }), NOW).expires,
    ).toBeNull();
    expect(
      validateShare(
        form({ limitTime: true, expires: past, savedExpires: past }),
        NOW,
      ).expires,
    ).toBeNull();
    expect(
      validateShare(form({ limitTime: true, expires: '' }), NOW).expires,
    ).not.toBeNull();
  });

  it('keeps the number of views within bounds only when limited', () => {
    expect(
      validateShare(form({ limitViews: true, maxViews: 0 }), NOW).views,
    ).not.toBeNull();
    expect(
      validateShare(form({ limitViews: true, maxViews: 5 }), NOW).views,
    ).toBeNull();
    expect(validateShare(form({ maxViews: 0 }), NOW).views).toBeNull();
  });

  it('offers noon of the next day as the default time limit', () => {
    const value = tomorrowNoon(NOW);

    expect(value).toBe('2026-12-11T12:00');
    expect(toLocalInput(new Date(value).toISOString())).toBe(value);
  });
});

describe('a link before the server answers', () => {
  const input = (overrides: Partial<ShareInput> = {}): ShareInput => ({
    name: 'Nowa nazwa',
    slug: '',
    password: { action: 'keep' },
    expiresAt: null,
    maxViews: 3,
    resetViews: false,
    catalogIds: [],
    topicIds: [],
    reelIds: [],
    ...overrides,
  });

  const saved: Share = {
    id: 's-1',
    slug: 'kurs',
    name: 'Stara nazwa',
    hasPassword: true,
    expiresAt: null,
    maxViews: null,
    viewCount: 4,
    createdAt: '2026-10-10T10:00:00.000Z',
    catalogIds: [],
    topicIds: [],
    reelIds: [],
    reelTopics: {},
  };

  it('keeps the address, password and views of the saved link', () => {
    const next = shareFromInput(input(), 's-1', saved);

    expect(next).toMatchObject({
      name: 'Nowa nazwa',
      slug: 'kurs',
      hasPassword: true,
      viewCount: 4,
      maxViews: 3,
    });
  });

  it('applies a cleared password and a reset counter', () => {
    const next = shareFromInput(
      input({ password: { action: 'clear' }, resetViews: true }),
      's-1',
      saved,
    );

    expect(next).toMatchObject({ hasPassword: false, viewCount: 0 });
  });

  it('shows a placeholder address for a new link until the server picks one', () => {
    expect(shareFromInput(input(), 'tmp-1')).toMatchObject({
      slug: '…',
      hasPassword: false,
      viewCount: 0,
    });
  });
});
