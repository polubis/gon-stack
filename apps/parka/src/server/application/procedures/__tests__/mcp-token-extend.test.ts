// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, ok, ROW, run, TOKEN_ID } from './mcp-token-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./mcp-token-db');
  return supabaseServerMock;
});

const { extendMcpToken } = await import('../extend-mcp-token');

const LATER = '2099-06-01T00:00:00.000Z';

beforeEach(() => fakeDb.reset());

describe('extend mcp token', () => {
  it('moves the expiry to the picked moment', async () => {
    fakeDb.results.select = ok({
      expires_at: '2099-01-01T00:00:00.000Z',
      revoked_at: null,
    });
    fakeDb.results.update = ok({ ...ROW, expires_at: LATER });

    const response = await run(extendMcpToken, {
      id: TOKEN_ID,
      expiresAt: LATER,
    });

    expect(fakeDb.on('update')[0]!.payload).toEqual({ expires_at: LATER });
    expect(response).toMatchObject({ code: 200, data: { expiresAt: LATER } });
  });

  it('extends an expired token if the new moment is in the future', async () => {
    fakeDb.results.select = ok({
      expires_at: '2020-01-01T00:00:00.000Z',
      revoked_at: null,
    });
    fakeDb.results.update = ok({ ...ROW, expires_at: LATER });

    expect(
      await run(extendMcpToken, { id: TOKEN_ID, expiresAt: LATER }),
    ).toMatchObject({ code: 200, data: { status: 'active' } });
  });

  it('refuses a moment before the current expiry', async () => {
    fakeDb.results.select = ok({
      expires_at: '2099-12-01T00:00:00.000Z',
      revoked_at: null,
    });

    expect(
      await run(extendMcpToken, { id: TOKEN_ID, expiresAt: LATER }),
    ).toMatchObject({ code: 400 });
    expect(fakeDb.on('update')).toHaveLength(0);
  });

  it('refuses a moment in the past', async () => {
    fakeDb.results.select = ok({
      expires_at: '2020-01-01T00:00:00.000Z',
      revoked_at: null,
    });

    expect(
      await run(extendMcpToken, {
        id: TOKEN_ID,
        expiresAt: '2021-01-01T00:00:00.000Z',
      }),
    ).toMatchObject({ code: 400 });
  });

  it('answers conflict for a token that never expires', async () => {
    fakeDb.results.select = ok({ expires_at: null, revoked_at: null });

    expect(
      await run(extendMcpToken, { id: TOKEN_ID, expiresAt: LATER }),
    ).toMatchObject({ code: 409 });
  });

  it('answers conflict for a paused token', async () => {
    fakeDb.results.select = ok({
      expires_at: '2099-01-01T00:00:00.000Z',
      revoked_at: '2026-11-01T00:00:00.000Z',
    });

    expect(
      await run(extendMcpToken, { id: TOKEN_ID, expiresAt: LATER }),
    ).toMatchObject({ code: 409 });
  });

  it('answers conflict when the token was paused meanwhile', async () => {
    fakeDb.results.select = ok({
      expires_at: '2099-01-01T00:00:00.000Z',
      revoked_at: null,
    });
    fakeDb.results.update = ok(null);

    expect(
      await run(extendMcpToken, { id: TOKEN_ID, expiresAt: LATER }),
    ).toMatchObject({ code: 409 });
  });

  it('answers not found for a token of someone else', async () => {
    fakeDb.results.select = ok(null);

    expect(
      await run(extendMcpToken, { id: TOKEN_ID, expiresAt: LATER }),
    ).toMatchObject({ code: 404 });
  });

  it('refuses a date that is not an ISO moment', async () => {
    expect(
      await run(extendMcpToken, { id: TOKEN_ID, expiresAt: 'tomorrow' }),
    ).toMatchObject({ code: 400 });
    expect(fakeDb.calls).toHaveLength(0);
  });
});
