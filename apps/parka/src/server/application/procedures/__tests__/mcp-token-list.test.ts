// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, ME, ok, ROW, run, TOKEN_ID } from './mcp-token-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./mcp-token-db');
  return supabaseServerMock;
});

const { listMcpTokens } = await import('../list-mcp-tokens');

beforeEach(() => fakeDb.reset());

describe('list mcp tokens', () => {
  it('lists only own tokens', async () => {
    fakeDb.results.select = ok([ROW]);

    await run(listMcpTokens, {});

    expect(fakeDb.on('select')[0]!.eq).toContainEqual(['user_id', ME]);
  });

  it('shows hint and tail but never a secret or hash', async () => {
    fakeDb.results.select = ok([ROW]);

    const response = (await run(listMcpTokens, {})) as {
      data: Record<string, unknown>[];
    };

    expect(response.data[0]).toMatchObject({
      id: TOKEN_ID,
      hint: 'Zq8x',
      tail: 'Yb6k',
    });
    expect(JSON.stringify(response)).not.toMatch(/hash|secret/);
  });

  it('marks tokens as active, expired or revoked', async () => {
    fakeDb.results.select = ok([
      ROW,
      { ...ROW, id: 'b', expires_at: '2020-01-01T00:00:00.000Z' },
      { ...ROW, id: 'c', revoked_at: '2026-11-01T00:00:00.000Z' },
    ]);

    const response = (await run(listMcpTokens, {})) as {
      data: { status: string }[];
    };

    expect(response.data.map((token) => token.status)).toEqual([
      'active',
      'expired',
      'revoked',
    ]);
  });

  it('answers with an empty list for an account without tokens', async () => {
    fakeDb.results.select = ok([]);

    expect(await run(listMcpTokens, {})).toEqual({ code: 200, data: [] });
  });

  it('refuses a signed-out visitor', async () => {
    fakeDb.signedIn = false;

    expect(await run(listMcpTokens, {})).toMatchObject({ code: 401 });
  });

  it('answers with an error code when the read fails', async () => {
    fakeDb.results.select = { data: null, error: { code: '42501' } };

    const response = (await run(listMcpTokens, {})) as { code: number };

    expect(response.code).not.toBe(200);
  });
});
