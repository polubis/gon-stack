// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { renameMcpToken } = await import('../rename-mcp-token');
const { deleteMcpToken } = await import('../delete-mcp-token');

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

const rename = (name: string) => call(renameMcpToken, { id: ID, name });

beforeEach(() => db.reset());

describe('rename mcp token', () => {
  it('changes only the label', async () => {
    db.seed('mcp_tokens', token());

    const response = await rename(' Cursor ');

    expect(response).toMatchObject({ code: 200, data: { name: 'Cursor' } });
    expect(stored()).toEqual(token({ name: 'Cursor' }));
  });

  it('answers not found for a token of someone else', async () => {
    db.seed('mcp_tokens', token({ user_id: OTHER }));

    expect(await rename('Cursor')).toMatchObject({ code: 404 });
    expect(stored().name).toBe('Claude Desktop');
  });

  it.each([
    ['blank', ' '],
    ['too long', 'x'.repeat(61)],
  ])('refuses a %s name', async (_label, name) => {
    db.seed('mcp_tokens', token());

    expect(await rename(name)).toMatchObject({ code: 400 });
    expect(stored().name).toBe('Claude Desktop');
  });
});

describe('delete mcp token', () => {
  it('removes an own token', async () => {
    db.seed('mcp_tokens', token());

    expect(await call(deleteMcpToken, { id: ID })).toEqual({
      code: 200,
      ok: true,
    });
    expect(db.rows('mcp_tokens')).toEqual([]);
  });

  it('answers not found and keeps a token of someone else', async () => {
    db.seed('mcp_tokens', token({ user_id: OTHER }));

    expect(await call(deleteMcpToken, { id: ID })).toMatchObject({
      code: 404,
    });
    expect(db.rows('mcp_tokens')).toHaveLength(1);
  });

  it('refuses an id that is not a uuid', async () => {
    expect(await call(deleteMcpToken, { id: 'nope' })).toMatchObject({
      code: 400,
    });
  });

  it('refuses a signed-out visitor', async () => {
    db.seed('mcp_tokens', token());
    db.signedIn = false;

    expect(await call(deleteMcpToken, { id: ID })).toMatchObject({
      code: 401,
    });
    expect(db.rows('mcp_tokens')).toHaveLength(1);
  });
});
