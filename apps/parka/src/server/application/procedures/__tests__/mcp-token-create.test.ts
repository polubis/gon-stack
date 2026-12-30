// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { createMcpToken } = await import('../create-mcp-token');

const ID = '0b9a4a52-1111-4111-8111-111111111111';

const token = (over: Row = {}): Row => ({
  id: ID,
  user_id: ME,
  name: 'Claude Desktop',
  token_hash: 'old-hash',
  token_hint: 'Zq8x',
  token_tail: 'Yb6k',
  ttl_days: 30,
  expires_at: '2099-01-01T00:00:00.000Z',
  revoked_at: null,
  rotated_at: null,
  last_used_at: null,
  created_at: '2026-10-24T10:00:00.000Z',
  ...over,
});

const stored = () => db.rows('mcp_tokens')[0]!;

type Created = { code: number; data: { token: string } };

const create = (name = 'Cursor', ttlDays: number | null = 30) =>
  call<Created>(createMcpToken, { name, ttlDays });

const owned = (count: number, user_id = ME) =>
  Array.from({ length: count }, (_, i) =>
    token({ id: `${user_id}-${i}`, user_id }),
  );

beforeEach(() => {
  db.reset();
  db.onInsert.mcp_tokens = (row) => ({
    ...row,
    id: ID,
    revoked_at: null,
    rotated_at: null,
    last_used_at: null,
    created_at: '2026-10-24T10:00:00.000Z',
  });
});

describe('create mcp token', () => {
  it('hands out the secret once and stores only its hash', async () => {
    const response = await create();

    expect(response.code).toBe(201);
    expect(response.data.token).toMatch(/^parka_mcp_/);
    expect(stored().token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(stored())).not.toContain(response.data.token);
  });

  it('keeps the token for its owner with the trimmed name', async () => {
    await create('  Cursor  ', 7);

    expect(stored()).toMatchObject({
      user_id: ME,
      name: 'Cursor',
      ttl_days: 7,
    });
  });

  it('gives a token that never expires no expiry', async () => {
    await create('Forever', null);

    expect(stored()).toMatchObject({ ttl_days: null, expires_at: null });
  });

  it('answers conflict at the limit of ten tokens', async () => {
    db.seed('mcp_tokens', ...owned(10));

    expect(await create('Eleventh')).toMatchObject({ code: 409 });
    expect(db.rows('mcp_tokens')).toHaveLength(10);
  });

  it('lets the tenth token be created', async () => {
    db.seed('mcp_tokens', ...owned(9));

    expect(await create('Tenth')).toMatchObject({ code: 201 });
  });

  it('counts only own tokens against the limit', async () => {
    db.seed('mcp_tokens', ...owned(10, OTHER));

    expect(await create()).toMatchObject({ code: 201 });
  });

  it.each([
    ['a blank name', '   ', 30],
    ['a name over 60 characters', 'x'.repeat(61), 30],
    ['an unsupported lifetime', 'Cursor', 12],
  ])('refuses %s', async (_label, name, ttlDays) => {
    expect(await create(name, ttlDays)).toMatchObject({ code: 400 });
    expect(db.rows('mcp_tokens')).toHaveLength(0);
  });

  it('refuses a signed-out visitor', async () => {
    db.signedIn = false;

    expect(await create()).toMatchObject({ code: 401 });
    expect(db.rows('mcp_tokens')).toHaveLength(0);
  });

  it('answers with an error when the table refuses', async () => {
    db.fail('mcp_tokens', '42501');

    expect(await create()).toMatchObject({ code: 500 });
  });
});
