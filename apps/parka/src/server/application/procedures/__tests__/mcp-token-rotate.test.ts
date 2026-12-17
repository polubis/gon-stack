// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, ok, ROW, run, TOKEN_ID } from './mcp-token-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./mcp-token-db');
  return supabaseServerMock;
});

const { rotateMcpToken } = await import('../rotate-mcp-token');

beforeEach(() => fakeDb.reset());

describe('rotate mcp token', () => {
  it('hands out a new secret and stores only its hash', async () => {
    fakeDb.results.select = ok({ ttl_days: 30, revoked_at: null });
    fakeDb.results.update = ok({
      ...ROW,
      rotated_at: '2026-11-18T00:00:00.000Z',
    });

    const response = (await run(rotateMcpToken, { id: TOKEN_ID })) as {
      code: number;
      data: { token: string };
    };

    const stored = fakeDb.on('update')[0]!.payload as Record<string, unknown>;
    expect(response.code).toBe(200);
    expect(response.data.token).toMatch(/^parka_mcp_/);
    expect(stored.token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(stored)).not.toContain(response.data.token);
  });

  it('restarts the lifetime and forgets the last use', async () => {
    fakeDb.results.select = ok({ ttl_days: 7, revoked_at: null });
    fakeDb.results.update = ok(ROW);

    await run(rotateMcpToken, { id: TOKEN_ID });

    expect(fakeDb.on('update')[0]!.payload).toMatchObject({
      expires_at: expect.any(String),
      rotated_at: expect.any(String),
      last_used_at: null,
    });
  });

  it('keeps a token that never expires without expiry', async () => {
    fakeDb.results.select = ok({ ttl_days: null, revoked_at: null });
    fakeDb.results.update = ok({ ...ROW, ttl_days: null, expires_at: null });

    await run(rotateMcpToken, { id: TOKEN_ID });

    expect(fakeDb.on('update')[0]!.payload).toMatchObject({ expires_at: null });
  });

  it('answers conflict for a paused token', async () => {
    fakeDb.results.select = ok({
      ttl_days: 30,
      revoked_at: '2026-11-01T00:00:00.000Z',
    });

    expect(await run(rotateMcpToken, { id: TOKEN_ID })).toMatchObject({
      code: 409,
    });
    expect(fakeDb.on('update')).toHaveLength(0);
  });

  it('answers conflict when the token was paused meanwhile', async () => {
    fakeDb.results.select = ok({ ttl_days: 30, revoked_at: null });
    fakeDb.results.update = ok(null);

    expect(await run(rotateMcpToken, { id: TOKEN_ID })).toMatchObject({
      code: 409,
    });
  });

  it('updates only a token that is still not paused', async () => {
    fakeDb.results.select = ok({ ttl_days: 30, revoked_at: null });
    fakeDb.results.update = ok(ROW);

    await run(rotateMcpToken, { id: TOKEN_ID });

    expect(fakeDb.on('update')[0]!.is).toContainEqual(['revoked_at', null]);
  });

  it('answers not found for a token of someone else', async () => {
    fakeDb.results.select = ok(null);

    expect(await run(rotateMcpToken, { id: TOKEN_ID })).toMatchObject({
      code: 404,
    });
  });
});
