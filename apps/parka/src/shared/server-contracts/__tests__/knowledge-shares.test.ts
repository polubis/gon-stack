import { describe, expect, it } from 'vitest';
import {
  createKnowledgeShareSchema,
  openKnowledgeShareSchema,
  SHARE_MAX_ITEMS,
  SHARE_SLUG_PATTERN,
  updateKnowledgeShareSchema,
} from '../schemas/knowledge-shares';

const CATALOG = '3f1c2a52-8c6e-4f7e-9b1c-2a3b4c5d6e7f';
const OTHER = '5a1c2a52-8c6e-4f7e-9b1c-2a3b4c5d6e70';

const input = () => createKnowledgeShareSchema().shape.in;
const valid = (over: Record<string, unknown> = {}) => ({
  name: 'Kurs',
  password: { action: 'clear' },
  catalogIds: [CATALOG],
  ...over,
});

describe('share link contract: owner input', () => {
  it('takes a name and a pick, everything else is optional', () => {
    const parsed = input().parse(valid());

    expect(parsed).toMatchObject({
      name: 'Kurs',
      expiresAt: null,
      maxViews: null,
      topicIds: [],
      reelIds: [],
    });
    expect(parsed.slug).toBeUndefined();
  });

  it.each([
    ['empty name', { name: '   ' }],
    ['nothing picked', { catalogIds: [] }],
    ['unknown id format', { catalogIds: ['not-a-uuid'] }],
    [
      'too many picks',
      {
        catalogIds: Array.from({ length: SHARE_MAX_ITEMS + 1 }, () => CATALOG),
      },
    ],
    ['zero views', { maxViews: 0 }],
    ['negative views', { maxViews: -1 }],
    ['fractional views', { maxViews: 1.5 }],
    ['views above the cap', { maxViews: 1_000_001 }],
    ['time without a zone', { expiresAt: '2031-01-01T10:00:00' }],
    ['time that is not a date', { expiresAt: 'tomorrow' }],
    [
      'create that keeps a password nobody set',
      { password: { action: 'keep' } },
    ],
  ])('refuses %s', (_label, over) => {
    expect(input().safeParse(valid(over)).success).toBe(false);
  });

  it.each([
    'ab',
    'a'.repeat(61),
    '-start',
    'end-',
    'has space',
    'under_score',
    'dot.dot',
    'slash/slash',
    '../etc',
    'zażółć',
    '<script>',
  ])('refuses the address %j', (slug) => {
    expect(input().safeParse(valid({ slug })).success).toBe(false);
  });

  it.each(['abc', 'kurs-sql', 'a1-b2-c3', 'x'.repeat(60), '123'])(
    'accepts the address %j',
    (slug) => {
      expect(input().safeParse(valid({ slug })).success).toBe(true);
    },
  );

  it('reads an address as lower case and treats an empty one as none', () => {
    expect(input().parse(valid({ slug: '  KURS-SQL ' })).slug).toBe('kurs-sql');
    expect(input().parse(valid({ slug: '' })).slug).toBeUndefined();
  });

  it('exposes the same address rule to the browser', () => {
    expect(SHARE_SLUG_PATTERN.test('kurs-sql')).toBe(true);
    expect(SHARE_SLUG_PATTERN.test('Kurs')).toBe(false);
  });

  it('wants a password of 8 characters and no more than 72 bytes', () => {
    const set = (value: string) =>
      input().safeParse(valid({ password: { action: 'set', value } })).success;

    expect(set('1234567')).toBe(false);
    expect(set('12345678')).toBe(true);
    expect(set('a'.repeat(72))).toBe(true);
    expect(set('a'.repeat(73))).toBe(false);
    // 40 characters of 2 bytes: short in letters, 80 bytes for bcrypt.
    expect(set('ż'.repeat(40))).toBe(false);
  });

  it('knows no other password action', () => {
    expect(
      input().safeParse(valid({ password: { action: 'reveal' } })).success,
    ).toBe(false);
  });

  it('lets an edit keep the password', () => {
    const edit = updateKnowledgeShareSchema().shape.in.safeParse({
      id: CATALOG,
      ...valid({ password: { action: 'keep' } }),
    });

    expect(edit.success).toBe(true);
  });

  it('combines a time limit and a view limit', () => {
    const parsed = input().parse(
      valid({ expiresAt: '2031-01-01T10:00:00Z', maxViews: 5 }),
    );

    expect(parsed).toMatchObject({
      expiresAt: '2031-01-01T10:00:00Z',
      maxViews: 5,
    });
  });
});

describe('share link contract: the public open', () => {
  const open = () => openKnowledgeShareSchema().shape.in;

  it('takes an address and an optional password', () => {
    expect(open().parse({ slug: 'kurs' })).toEqual({ slug: 'kurs' });
    expect(open().parse({ slug: 'kurs', password: 'x' })).toEqual({
      slug: 'kurs',
      password: 'x',
    });
  });

  it('refuses an empty or absurdly long address or password', () => {
    expect(open().safeParse({ slug: '' }).success).toBe(false);
    expect(open().safeParse({ slug: 'a'.repeat(81) }).success).toBe(false);
    expect(
      open().safeParse({ slug: 'kurs', password: 'a'.repeat(201) }).success,
    ).toBe(false);
  });

  it('answers a shared tree with nothing about the owner', () => {
    const out = openKnowledgeShareSchema().shape.out.parse({
      code: 200,
      data: {
        name: 'Kurs',
        expiresAt: null,
        remainingViews: null,
        catalogs: [
          {
            id: CATALOG,
            name: 'SQL',
            description: '',
            topics: [
              {
                id: OTHER,
                title: 'Joiny',
                description: '',
                reels: [{ id: CATALOG, body: '# x' }],
                userId: 'leak',
              },
            ],
            owner: 'leak',
          },
        ],
        email: 'leak@example.com',
      },
    });

    expect(JSON.stringify(out)).not.toMatch(/leak/);
  });

  it.each([
    [{ code: 401, type: 'password-required', message: 'm' }],
    [{ code: 403, type: 'wrong-password', message: 'm' }],
    [{ code: 404, type: 'not-found', message: 'm' }],
    [{ code: 410, type: 'gone', reason: 'expired', message: 'm' }],
    [{ code: 410, type: 'gone', reason: 'exhausted', message: 'm' }],
    [{ code: 429, type: 'locked', retryAfter: 30, message: 'm' }],
  ])('has a typed answer for %j', (answer) => {
    expect(openKnowledgeShareSchema().shape.out.safeParse(answer).success).toBe(
      true,
    );
  });
});
