// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, ME, ok, ROW, run, TOKEN_ID } from './mcp-token-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./mcp-token-db');
  return supabaseServerMock;
});

const { revokeMcpToken } = await import('../revoke-mcp-token');
const { resumeMcpToken } = await import('../resume-mcp-token');

const REVOKED_AT = '2026-11-01T00:00:00.000Z';

beforeEach(() => fakeDb.reset());

describe('revoke mcp token', () => {
  it('pauses an active token with the time of the pause', async () => {
    fakeDb.results.select = ok(ROW);
    fakeDb.results.update = ok({ ...ROW, revoked_at: REVOKED_AT });

    const response = await run(revokeMcpToken, { id: TOKEN_ID });

    expect(fakeDb.on('update')[0]!.payload).toEqual({
      revoked_at: expect.any(String),
    });
    expect(response).toMatchObject({ code: 200, data: { status: 'revoked' } });
  });

  it('keeps the first pause when revoked again', async () => {
    fakeDb.results.select = ok({ ...ROW, revoked_at: REVOKED_AT });

    const response = await run(revokeMcpToken, { id: TOKEN_ID });

    expect(fakeDb.on('update')).toHaveLength(0);
    expect(response).toMatchObject({ code: 200, data: { status: 'revoked' } });
  });

  it('answers not found for a token of someone else', async () => {
    fakeDb.results.select = ok(null);

    expect(await run(revokeMcpToken, { id: TOKEN_ID })).toMatchObject({
      code: 404,
    });
    expect(fakeDb.on('update')).toHaveLength(0);
  });

  it('looks the token up among own tokens only', async () => {
    fakeDb.results.select = ok(null);

    await run(revokeMcpToken, { id: TOKEN_ID });

    expect(fakeDb.on('select')[0]!.eq).toContainEqual(['user_id', ME]);
  });
});

describe('resume mcp token', () => {
  it('lifts the pause and keeps the rest of the token', async () => {
    fakeDb.results.select = ok({ ...ROW, revoked_at: REVOKED_AT });
    fakeDb.results.update = ok(ROW);

    const response = await run(resumeMcpToken, { id: TOKEN_ID });

    expect(fakeDb.on('update')[0]!.payload).toEqual({ revoked_at: null });
    expect(response).toMatchObject({ code: 200, data: { status: 'active' } });
  });

  it('changes nothing for a token that is not paused', async () => {
    fakeDb.results.select = ok(ROW);

    const response = await run(resumeMcpToken, { id: TOKEN_ID });

    expect(fakeDb.on('update')).toHaveLength(0);
    expect(response).toMatchObject({ code: 200, data: { status: 'active' } });
  });

  it('leaves a token that expired meanwhile expired', async () => {
    const expired = { ...ROW, expires_at: '2020-01-01T00:00:00.000Z' };
    fakeDb.results.select = ok({ ...expired, revoked_at: REVOKED_AT });
    fakeDb.results.update = ok(expired);

    expect(await run(resumeMcpToken, { id: TOKEN_ID })).toMatchObject({
      data: { status: 'expired' },
    });
  });

  it('answers not found for a token of someone else', async () => {
    fakeDb.results.select = ok(null);

    expect(await run(resumeMcpToken, { id: TOKEN_ID })).toMatchObject({
      code: 404,
    });
  });
});
