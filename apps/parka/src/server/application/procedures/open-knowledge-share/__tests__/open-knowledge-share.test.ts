// @vitest-environment node
import type { APIContext } from 'astro';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Rpc = { fn: string; args: Record<string, unknown> };
let rpcCalls: Rpc[] = [];
let rpcAnswer: { data: unknown; error: unknown } = { data: null, error: null };
let signedIn = false;

vi.mock('@/shared/data-sources/supabase-server', () => ({
  supabaseServer: () => ({
    auth: {
      getUser: async () => ({
        data: {
          user: signedIn
            ? { id: 'u1', email: 'a@b.c', user_metadata: {} }
            : null,
        },
        error: signedIn ? null : { message: 'no session' },
      }),
    },
    rpc: async (fn: string, args: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      return rpcAnswer;
    },
  }),
}));

const { openKnowledgeShare } = await import('..');

const open = (body: unknown) =>
  openKnowledgeShare(async () => body, {
    request: new Request('http://localhost/api/share/open/', {
      method: 'POST',
    }),
    cookies: {},
    locals: {},
  } as unknown as APIContext);

const answer = (data: unknown) => {
  rpcAnswer = { data, error: null };
};

beforeEach(() => {
  rpcCalls = [];
  signedIn = false;
  rpcAnswer = { data: null, error: null };
});

describe('open a shared link (public procedure)', () => {
  it('needs no session and passes only the address and the password to the database', async () => {
    answer({ outcome: 'not_found' });

    await open({ slug: 'kurs', password: 'secret-pass' });

    expect(rpcCalls).toEqual([
      {
        fn: 'knowledge_share_open',
        args: { p_slug: 'kurs', p_password: 'secret-pass' },
      },
    ]);
  });

  it('returns the shared tree on success', async () => {
    answer({
      outcome: 'ok',
      data: {
        name: 'Kurs',
        expiresAt: null,
        remainingViews: 2,
        catalogs: [],
      },
    });

    expect(await open({ slug: 'kurs' })).toEqual({
      code: 200,
      data: { name: 'Kurs', expiresAt: null, remainingViews: 2, catalogs: [] },
    });
  });

  it.each([
    [{ outcome: 'password_required' }, 401, 'password-required'],
    [{ outcome: 'wrong_password' }, 403, 'wrong-password'],
    [{ outcome: 'not_found' }, 404, 'not-found'],
    [{ outcome: 'expired' }, 410, 'gone'],
    [{ outcome: 'exhausted' }, 410, 'gone'],
    [{ outcome: 'locked', retryAfter: 42 }, 429, 'locked'],
  ])('maps the outcome %j to %s', async (outcome, code, type) => {
    answer(outcome);

    expect(await open({ slug: 'kurs' })).toMatchObject({ code, type });
  });

  it('says which limit ended the link and how long a lock lasts', async () => {
    answer({ outcome: 'expired' });
    expect(await open({ slug: 'kurs' })).toMatchObject({ reason: 'expired' });
    answer({ outcome: 'exhausted' });
    expect(await open({ slug: 'kurs' })).toMatchObject({ reason: 'exhausted' });
    answer({ outcome: 'locked', retryAfter: 42 });
    expect(await open({ slug: 'kurs' })).toMatchObject({ retryAfter: 42 });
  });

  it('never returns content together with a failure outcome', async () => {
    answer({
      outcome: 'wrong_password',
      data: { catalogs: [{ name: 'leak' }] },
    });

    expect(JSON.stringify(await open({ slug: 'kurs' }))).not.toContain('leak');
  });

  it('refuses a malformed request before touching the database', async () => {
    expect(await open({})).toMatchObject({ code: 400 });
    expect(
      await open({ slug: 'kurs', password: 'x'.repeat(201) }),
    ).toMatchObject({
      code: 400,
    });
    expect(rpcCalls).toHaveLength(0);
  });

  it('hides a database failure behind a generic error', async () => {
    rpcAnswer = {
      data: null,
      error: { code: 'XX000', message: 'relation knowledge_shares exploded' },
    };

    const result = await open({ slug: 'kurs' });

    expect(result).toMatchObject({ code: 500 });
    expect(JSON.stringify(result)).not.toContain('exploded');
  });

  it('answers 500 instead of passing on an answer it does not understand', async () => {
    answer({ outcome: 'surprise', secret: 'x' });

    const result = await open({ slug: 'kurs' });

    expect(result).toMatchObject({ code: 500 });
    expect(JSON.stringify(result)).not.toContain('secret');
  });

  it('works the same for a signed-in visitor', async () => {
    signedIn = true;
    answer({ outcome: 'not_found' });

    expect(await open({ slug: 'kurs' })).toMatchObject({ code: 404 });
  });
});
