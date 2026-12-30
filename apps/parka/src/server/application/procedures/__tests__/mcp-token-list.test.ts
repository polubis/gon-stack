// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { listMcpTokens } = await import('../list-mcp-tokens');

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

type Listed = { code: number; data: { id: string; status: string }[] };

beforeEach(() => db.reset());

describe('list mcp tokens', () => {
  it('lists own tokens only, newest first', async () => {
    db.seed(
      'mcp_tokens',
      token({ id: 'older' }),
      token({ id: 'newer', created_at: '2026-11-24T10:00:00.000Z' }),
      token({ id: 'foreign', user_id: OTHER }),
    );

    const response = await call<Listed>(listMcpTokens);

    expect(response.data.map((t) => t.id)).toEqual(['newer', 'older']);
  });

  it('shows hint and tail but never the stored hash', async () => {
    db.seed('mcp_tokens', token());

    const response = await call<Listed>(listMcpTokens);

    expect(response.data[0]).toMatchObject({ hint: 'Zq8x', tail: 'Yb6k' });
    expect(JSON.stringify(response)).not.toContain('old-hash');
  });

  it('marks tokens as active, expired or revoked', async () => {
    db.seed(
      'mcp_tokens',
      token(),
      token({ id: 'b', expires_at: '2020-01-01T00:00:00.000Z' }),
      token({ id: 'c', revoked_at: PAUSED_AT }),
    );

    const response = await call<Listed>(listMcpTokens);

    expect(response.data.map((t) => t.status)).toEqual([
      'active',
      'expired',
      'revoked',
    ]);
  });

  it('answers with an empty list for an account without tokens', async () => {
    expect(await call(listMcpTokens)).toEqual({ code: 200, data: [] });
  });

  it('refuses a signed-out visitor', async () => {
    db.signedIn = false;

    expect(await call(listMcpTokens)).toMatchObject({ code: 401 });
  });

  it('answers a failed read without database details', async () => {
    db.fail('mcp_tokens', '42501');

    expect(await call(listMcpTokens)).toMatchObject({
      code: 500,
      message: 'Internal Server Error',
    });
  });
});
