// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { rotateMcpToken } = await import('../rotate-mcp-token');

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

type Rotated = { code: number; data: { token: string } };

const rotate = () => call<Rotated>(rotateMcpToken, { id: ID });

beforeEach(() => db.reset());

describe('rotate mcp token', () => {
  it('replaces the secret and stores only the new hash', async () => {
    db.seed('mcp_tokens', token());

    const response = await rotate();

    expect(response.code).toBe(200);
    expect(response.data.token).toMatch(/^parka_mcp_/);
    expect(stored().token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(stored())).not.toContain(response.data.token);
  });

  it('restarts the lifetime and forgets the last use', async () => {
    const before = '2026-01-01T00:00:00.000Z';
    db.seed(
      'mcp_tokens',
      token({ ttl_days: 7, expires_at: before, last_used_at: before }),
    );

    await rotate();

    expect(Date.parse(stored().expires_at as string)).toBeGreaterThan(
      Date.now(),
    );
    expect(stored()).toMatchObject({
      rotated_at: expect.any(String),
      last_used_at: null,
    });
  });

  it('keeps a token that never expires without expiry', async () => {
    db.seed('mcp_tokens', token({ ttl_days: null, expires_at: null }));

    await rotate();

    expect(stored().expires_at).toBeNull();
  });

  it('answers conflict for a paused token and keeps its secret', async () => {
    db.seed('mcp_tokens', token({ revoked_at: PAUSED_AT }));

    expect(await rotate()).toMatchObject({ code: 409 });
    expect(stored().token_hash).toBe('old-hash');
  });

  it('answers conflict when the token was paused meanwhile', async () => {
    db.seed('mcp_tokens', token());
    db.afterRead.mcp_tokens = () => {
      stored().revoked_at = PAUSED_AT;
    };

    expect(await rotate()).toMatchObject({ code: 409 });
    expect(stored().token_hash).toBe('old-hash');
  });

  it('answers not found for a token of someone else', async () => {
    db.seed('mcp_tokens', token({ user_id: OTHER }));

    expect(await rotate()).toMatchObject({ code: 404 });
    expect(stored().token_hash).toBe('old-hash');
  });
});
