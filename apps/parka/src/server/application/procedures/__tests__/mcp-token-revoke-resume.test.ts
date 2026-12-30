// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME, OTHER, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { revokeMcpToken } = await import('../revoke-mcp-token');
const { resumeMcpToken } = await import('../resume-mcp-token');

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

const revoke = () => call(revokeMcpToken, { id: ID });
const resume = () => call(resumeMcpToken, { id: ID });

beforeEach(() => db.reset());

describe('revoke mcp token', () => {
  it('pauses an active token', async () => {
    db.seed('mcp_tokens', token());

    const response = await revoke();

    expect(response).toMatchObject({ code: 200, data: { status: 'revoked' } });
    expect(stored().revoked_at).toEqual(expect.any(String));
  });

  it('keeps the first pause when revoked again', async () => {
    db.seed('mcp_tokens', token({ revoked_at: PAUSED_AT }));

    expect(await revoke()).toMatchObject({ data: { status: 'revoked' } });
    expect(stored().revoked_at).toBe(PAUSED_AT);
  });

  it('answers not found for a token of someone else', async () => {
    db.seed('mcp_tokens', token({ user_id: OTHER }));

    expect(await revoke()).toMatchObject({ code: 404 });
    expect(stored().revoked_at).toBeNull();
  });
});

describe('resume mcp token', () => {
  it('lifts the pause and keeps the secret', async () => {
    db.seed('mcp_tokens', token({ revoked_at: PAUSED_AT }));

    const response = await resume();

    expect(response).toMatchObject({ code: 200, data: { status: 'active' } });
    expect(stored()).toMatchObject({
      revoked_at: null,
      token_hash: 'old-hash',
    });
  });

  it('changes nothing for a token that is not paused', async () => {
    db.seed('mcp_tokens', token());

    expect(await resume()).toMatchObject({ data: { status: 'active' } });
    expect(stored()).toEqual(token());
  });

  it('leaves a token that expired meanwhile expired', async () => {
    db.seed(
      'mcp_tokens',
      token({
        expires_at: '2020-01-01T00:00:00.000Z',
        revoked_at: PAUSED_AT,
      }),
    );

    expect(await resume()).toMatchObject({ data: { status: 'expired' } });
  });

  it('answers not found for a token of someone else', async () => {
    db.seed('mcp_tokens', token({ user_id: OTHER, revoked_at: PAUSED_AT }));

    expect(await resume()).toMatchObject({ code: 404 });
    expect(stored().revoked_at).toBe(PAUSED_AT);
  });
});
