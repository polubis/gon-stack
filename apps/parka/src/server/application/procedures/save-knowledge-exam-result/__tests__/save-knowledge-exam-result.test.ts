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

const { saveKnowledgeExamResult } = await import('..');

const SESSION = 'ab'.repeat(24);
const REEL = '00000000-0000-4000-8000-000000000001';

const save = (body: unknown) =>
  saveKnowledgeExamResult(async () => body, {
    request: new Request('http://localhost/api/knowledge/exams/results/', {
      method: 'POST',
    }),
    cookies: {},
    locals: {},
  } as unknown as APIContext);

const answer = (data: unknown) => {
  rpcAnswer = { data, error: null };
};

const valid = {
  reelId: REEL,
  exam: 0,
  session: SESSION,
  score: 2,
  total: 3,
  durationMs: 4000,
};

beforeEach(() => {
  rpcCalls = [];
  rpcAnswer = { data: null, error: null };
});

describe('save an exam result (public procedure)', () => {
  it('passes the result and the device session to the database', async () => {
    answer({
      outcome: 'ok',
      attempt: 1,
      attemptsUsed: 1,
      maxAttempts: 2,
      savedTo: 'device',
    });

    const result = await save({
      ...valid,
      slug: 'kurs',
      password: 'secret-pass',
    });

    expect(result).toEqual({
      code: 201,
      data: { attempt: 1, attemptsUsed: 1, maxAttempts: 2, savedTo: 'device' },
    });
    expect(rpcCalls).toEqual([
      {
        fn: 'knowledge_exam_submit',
        args: {
          p_reel: REEL,
          p_exam: 0,
          p_session: SESSION,
          p_slug: 'kurs',
          p_password: 'secret-pass',
          p_score: 2,
          p_total: 3,
          p_duration_ms: 4000,
          p_timed_out: false,
        },
      },
    ]);
  });

  it('says where a signed-in result went', async () => {
    answer({
      outcome: 'ok',
      attempt: 2,
      attemptsUsed: 2,
      maxAttempts: 3,
      savedTo: 'account',
    });

    const result = await save(valid);

    expect(result).toMatchObject({ code: 201, data: { savedTo: 'account' } });
  });

  it('answers 409 when no attempts are left', async () => {
    answer({ outcome: 'attempts_exhausted', attemptsUsed: 2, maxAttempts: 2 });

    expect(await save(valid)).toMatchObject({
      code: 409,
      type: 'attempts-exhausted',
    });
  });

  it.each([
    ['not_found', 404, 'not-found'],
    ['password_required', 401, 'password-required'],
    ['wrong_password', 403, 'wrong-password'],
    ['expired', 410, 'gone'],
    ['invalid', 400, 'bad-request'],
    ['rate_limited', 429, 'too-many-requests'],
  ])('maps the outcome %s to %i', async (outcome, code, type) => {
    answer({ outcome, retryAfter: 3600 });

    expect(await save(valid)).toMatchObject({ code, type });
  });

  it('tells how long a locked link stays locked', async () => {
    answer({ outcome: 'locked', retryAfter: 120 });

    expect(await save(valid)).toMatchObject({
      code: 429,
      type: 'locked',
      retryAfter: 120,
    });
  });

  it.each([
    ['a session that is not hex', { session: 'not-hex' }],
    ['a score above the total', { score: 4 }],
    ['a reel that is not an id', { reelId: 'x' }],
    ['an exam position out of range', { exam: 50 }],
    ['a negative duration', { durationMs: -1 }],
  ])('refuses %s before it reaches the database', async (_name, patch) => {
    expect(await save({ ...valid, ...patch })).toMatchObject({ code: 400 });
    expect(rpcCalls).toEqual([]);
  });

  it('hides database failures behind a fixed message', async () => {
    rpcAnswer = {
      data: null,
      error: { code: 'XX000', message: 'boom with details', details: '' },
    };

    const result = await save(valid);

    expect(result).toMatchObject({ code: 500, type: 'internal-server' });
    expect(JSON.stringify(result)).not.toContain('boom');
  });
});
