// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, ME, ok, ROW, run } from './mcp-token-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./mcp-token-db');
  return supabaseServerMock;
});

const { createMcpToken } = await import('../create-mcp-token');

beforeEach(() => fakeDb.reset());

describe('create mcp token', () => {
  it('hands out the secret once and stores only its hash', async () => {
    fakeDb.results.select = ok(null, 0);
    fakeDb.results.insert = ok(ROW);

    const response = (await run(createMcpToken, {
      name: 'Cursor',
      ttlDays: 30,
    })) as { code: number; data: { token: string } };

    const stored = fakeDb.on('insert')[0]!.payload as Record<string, unknown>;
    expect(response.code).toBe(201);
    expect(response.data.token).toMatch(/^parka_mcp_/);
    expect(stored.token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(stored)).not.toContain(response.data.token);
  });

  it('keeps the token for the signed-in owner with the chosen name', async () => {
    fakeDb.results.select = ok(null, 0);
    fakeDb.results.insert = ok(ROW);

    await run(createMcpToken, { name: '  Cursor  ', ttlDays: 7 });

    expect(fakeDb.on('insert')[0]!.payload).toMatchObject({
      user_id: ME,
      name: 'Cursor',
      ttl_days: 7,
    });
  });

  it('stores no expiry for a token that never expires', async () => {
    fakeDb.results.select = ok(null, 0);
    fakeDb.results.insert = ok({ ...ROW, ttl_days: null, expires_at: null });

    await run(createMcpToken, { name: 'Forever', ttlDays: null });

    expect(fakeDb.on('insert')[0]!.payload).toMatchObject({
      ttl_days: null,
      expires_at: null,
    });
  });

  it('answers conflict at the limit of ten tokens and writes nothing', async () => {
    fakeDb.results.select = ok(null, 10);

    const response = await run(createMcpToken, {
      name: 'Eleventh',
      ttlDays: 30,
    });

    expect(response).toMatchObject({ code: 409 });
    expect(fakeDb.on('insert')).toHaveLength(0);
  });

  it('still lets the tenth token be created', async () => {
    fakeDb.results.select = ok(null, 9);
    fakeDb.results.insert = ok(ROW);

    expect(
      await run(createMcpToken, { name: 'Tenth', ttlDays: 30 }),
    ).toMatchObject({ code: 201 });
  });

  it.each([
    ['a blank name', { name: '   ', ttlDays: 30 }],
    ['a name over 60 characters', { name: 'x'.repeat(61), ttlDays: 30 }],
    ['an unsupported lifetime', { name: 'Cursor', ttlDays: 12 }],
  ])('refuses %s before touching data', async (_label, input) => {
    const response = await run(createMcpToken, input);

    expect(response).toMatchObject({ code: 400 });
    expect(fakeDb.calls).toHaveLength(0);
  });

  it('refuses a signed-out visitor', async () => {
    fakeDb.signedIn = false;

    const response = await run(createMcpToken, { name: 'Cursor', ttlDays: 30 });

    expect(response).toMatchObject({ code: 401 });
    expect(fakeDb.on('insert')).toHaveLength(0);
  });

  it('answers with an error code when the insert fails', async () => {
    fakeDb.results.select = ok(null, 0);
    fakeDb.results.insert = { data: null, error: { code: '42501' } };

    const response = (await run(createMcpToken, {
      name: 'Cursor',
      ttlDays: 30,
    })) as { code: number };

    expect(response.code).not.toBe(201);
  });
});
