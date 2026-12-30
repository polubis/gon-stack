// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { extendMcpToken } = await import('../extend-mcp-token');

const ID = '0b9a4a52-1111-4111-8111-111111111111';
const PAUSED_AT = '2026-11-01T00:00:00.000Z';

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

const LATER = '2099-06-01T00:00:00.000Z';

const extend = (expiresAt = LATER) =>
  call(extendMcpToken, { id: ID, expiresAt });

beforeEach(() => db.reset());

describe('extend mcp token', () => {
  it('moves the expiry to the picked moment', async () => {
    db.seed('mcp_tokens', token());

    expect(await extend()).toMatchObject({
      code: 200,
      data: { expiresAt: LATER },
    });
    expect(stored().expires_at).toBe(LATER);
  });

  it('brings an expired token back to life', async () => {
    db.seed('mcp_tokens', token({ expires_at: '2020-01-01T00:00:00.000Z' }));

    expect(await extend()).toMatchObject({ data: { status: 'active' } });
  });

  it.each([
    ['before the current expiry', '2098-01-01T00:00:00.000Z', {}],
    [
      'in the past',
      '2021-01-01T00:00:00.000Z',
      { expires_at: '2020-01-01T00:00:00.000Z' },
    ],
  ])('refuses a moment %s', async (_label, expiresAt, over: Row) => {
    db.seed('mcp_tokens', token(over));

    expect(await extend(expiresAt)).toMatchObject({ code: 400 });
    expect(stored()).toEqual(token(over));
  });

  it.each([
    ['a token that never expires', { expires_at: null }],
    ['a paused token', { revoked_at: PAUSED_AT }],
  ])('answers conflict for %s', async (_label, over: Row) => {
    db.seed('mcp_tokens', token(over));

    expect(await extend()).toMatchObject({ code: 409 });
    expect(stored()).toEqual(token(over));
  });

  it('answers conflict when the token was paused meanwhile', async () => {
    db.seed('mcp_tokens', token());
    db.afterRead.mcp_tokens = () => {
      stored().revoked_at = PAUSED_AT;
    };

    expect(await extend()).toMatchObject({ code: 409 });
    expect(stored().expires_at).toBe('2099-01-01T00:00:00.000Z');
  });

  it('answers not found for a token of someone else', async () => {
    db.seed('mcp_tokens', token({ user_id: OTHER }));

    expect(await extend()).toMatchObject({ code: 404 });
  });

  it('refuses a date that is not an ISO moment', async () => {
    db.seed('mcp_tokens', token());

    expect(await extend('tomorrow')).toMatchObject({ code: 400 });
  });
});
