import type { APIContext } from 'astro';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { requestPasswordReset } from '../request-password-reset';

const AUTH = 'http://supabase.test';
const server = setupServer();

const ask = (email: string) =>
  requestPasswordReset(async () => ({ email }), {
    request: new Request('http://parka.test/api/auth/forgot-password/'),
    cookies: {},
    locals: {},
  } as unknown as APIContext);

const recovery = (status: number, code?: string) =>
  server.use(
    http.post(`${AUTH}/auth/v1/recover`, () =>
      HttpResponse.json(code ? { code: status, error_code: code } : {}, {
        status,
      }),
    ),
  );

beforeAll(() => {
  vi.stubEnv('PUBLIC_PARKA_SUPABASE_URL', AUTH);
  vi.stubEnv('PUBLIC_PARKA_SUPABASE_PUBLISHABLE_KEY', 'key');
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('password reset request', () => {
  it('answers the same when the mail limit of a known account is hit', async () => {
    recovery(200);
    const unknown = await ask('nobody@parka.test');
    recovery(429, 'over_email_send_rate_limit');
    const known = await ask('ada@parka.test');

    expect(known).toEqual(unknown);
    expect(known).toEqual({ code: 200, ok: true });
  });

  it('refuses the fourth request for one address', async () => {
    recovery(200);
    for (let i = 0; i < 3; i++) await ask('eve@parka.test');

    expect(await ask('EVE@parka.test')).toMatchObject({ code: 429 });
  });

  it('passes on the request limit of the auth server', async () => {
    recovery(429, 'over_request_rate_limit');

    expect(await ask('bob@parka.test')).toMatchObject({ code: 429 });
  });
});
