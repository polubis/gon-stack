// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, ME, ok, ROW, run, TOKEN_ID } from './mcp-token-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./mcp-token-db');
  return supabaseServerMock;
});

const { renameMcpToken } = await import('../rename-mcp-token');
const { deleteMcpToken } = await import('../delete-mcp-token');

beforeEach(() => fakeDb.reset());

describe('rename mcp token', () => {
  it('changes only the label of an own token', async () => {
    fakeDb.results.update = ok({ ...ROW, name: 'Cursor' });

    const response = await run(renameMcpToken, {
      id: TOKEN_ID,
      name: ' Cursor ',
    });

    const update = fakeDb.on('update')[0]!;
    expect(update.payload).toEqual({ name: 'Cursor' });
    expect(update.eq).toEqual([
      ['id', TOKEN_ID],
      ['user_id', ME],
    ]);
    expect(response).toMatchObject({ code: 200, data: { name: 'Cursor' } });
  });

  it('answers not found for a token of someone else', async () => {
    fakeDb.results.update = ok(null);

    expect(
      await run(renameMcpToken, { id: TOKEN_ID, name: 'Cursor' }),
    ).toMatchObject({ code: 404 });
  });

  it.each([
    ['blank', ' '],
    ['too long', 'x'.repeat(61)],
  ])('refuses a %s name before touching data', async (_label, name) => {
    expect(await run(renameMcpToken, { id: TOKEN_ID, name })).toMatchObject({
      code: 400,
    });
    expect(fakeDb.calls).toHaveLength(0);
  });
});

describe('delete mcp token', () => {
  it('deletes an own token', async () => {
    fakeDb.results.delete = ok([{ id: TOKEN_ID }]);

    const response = await run(deleteMcpToken, { id: TOKEN_ID });

    expect(response).toEqual({ code: 200, ok: true });
    expect(fakeDb.on('delete')[0]!.eq).toEqual([
      ['id', TOKEN_ID],
      ['user_id', ME],
    ]);
  });

  it('answers not found when no token was deleted', async () => {
    fakeDb.results.delete = ok([]);

    expect(await run(deleteMcpToken, { id: TOKEN_ID })).toMatchObject({
      code: 404,
    });
  });

  it('refuses an id that is not a uuid', async () => {
    expect(await run(deleteMcpToken, { id: 'nope' })).toMatchObject({
      code: 400,
    });
    expect(fakeDb.calls).toHaveLength(0);
  });

  it('refuses a signed-out visitor', async () => {
    fakeDb.signedIn = false;

    expect(await run(deleteMcpToken, { id: TOKEN_ID })).toMatchObject({
      code: 401,
    });
  });
});
