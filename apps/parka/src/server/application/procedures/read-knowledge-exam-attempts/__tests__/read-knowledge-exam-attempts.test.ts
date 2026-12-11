// @vitest-environment node
import type { APIContext } from 'astro';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Rpc = { fn: string; args: Record<string, unknown> };
let rpcCalls: Rpc[] = [];
let rpcAnswer: { data: unknown; error: unknown } = { data: null, error: null };

vi.mock('@/shared/data-sources/supabase-server', () => ({
  supabaseServer: () => ({
    rpc: async (fn: string, args: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      return rpcAnswer;
    },
  }),
}));

const { readKnowledgeExamAttempts } = await import('..');

const SESSION = 'cd'.repeat(24);
const REEL = '00000000-0000-4000-8000-000000000002';

const read = (body: unknown) =>
  readKnowledgeExamAttempts(async () => body, {
    request: new Request('http://localhost/api/knowledge/exams/attempts/', {
      method: 'POST',
    }),
    cookies: {},
    locals: {},
  } as unknown as APIContext);

beforeEach(() => {
  rpcCalls = [];
  rpcAnswer = { data: null, error: null };
});

describe('read exam attempts (public procedure)', () => {
  it('returns the attempts used and the best result', async () => {
    rpcAnswer = {
      data: {
        outcome: 'ok',
        attemptsUsed: 1,
        maxAttempts: 3,
        best: { score: 2, total: 3 },
      },
      error: null,
    };

    const result = await read({ reelId: REEL, exam: 1, session: SESSION });

    expect(result).toEqual({
      code: 200,
      data: { attemptsUsed: 1, maxAttempts: 3, best: { score: 2, total: 3 } },
    });
    expect(rpcCalls[0]).toEqual({
      fn: 'knowledge_exam_attempts',
      args: {
        p_reel: REEL,
        p_exam: 1,
        p_session: SESSION,
        p_slug: null,
        p_password: null,
      },
    });
  });

  it('answers 404 for a reel or exam that cannot be reached', async () => {
    rpcAnswer = { data: { outcome: 'not_found' }, error: null };

    expect(
      await read({ reelId: REEL, exam: 0, session: SESSION, slug: 'kurs' }),
    ).toMatchObject({ code: 404, type: 'not-found' });
  });

  it('asks for the password of a protected link', async () => {
    rpcAnswer = { data: { outcome: 'password_required' }, error: null };

    expect(
      await read({ reelId: REEL, exam: 0, session: SESSION, slug: 'kurs' }),
    ).toMatchObject({ code: 401, type: 'password-required' });
  });

  it('refuses a malformed session id', async () => {
    expect(
      await read({ reelId: REEL, exam: 0, session: 'short' }),
    ).toMatchObject({ code: 400 });
    expect(rpcCalls).toEqual([]);
  });
});
