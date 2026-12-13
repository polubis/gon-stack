// @vitest-environment node
import { http, HttpResponse } from 'msw';

import {
  apiContext,
  authError,
  authServer,
  authUrl,
  session,
} from '@/__tests__/supabase-auth';
import { POST } from '@/pages/api/auth/login';

beforeAll(() => authServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => authServer.resetHandlers());
afterAll(() => authServer.close());

const submit = (fields: Record<string, string>) =>
  apiContext({ body: new URLSearchParams(fields) });

const acceptPassword = (password: string) =>
  http.post(authUrl('/token'), async ({ request }) => {
    const body = (await request.json()) as { password: string };

    return body.password === password
      ? HttpResponse.json(session())
      : authError('Invalid login credentials');
  });

describe('signing in with email and password', () => {
  it('redirects to the dashboard and keeps the user signed in', async () => {
    authServer.use(acceptPassword('s3cret-pass'));
    const { context, storedCookies } = submit({
      email: 'jane@example.com',
      password: 's3cret-pass',
    });

    const response = await POST(context);

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/dashboard/');
    expect(storedCookies()).toContain('sb-127-auth-token');
  });

  it('answers with the reason when the password is wrong', async () => {
    authServer.use(acceptPassword('s3cret-pass'));
    const { context, storedCookies } = submit({
      email: 'jane@example.com',
      password: 'wrong',
    });

    const response = await POST(context);

    expect(response.headers.get('Location')).toBeNull();
    expect(await response.json()).toMatchObject({
      message: 'Invalid login credentials',
    });
    expect(storedCookies()).toEqual([]);
  });

  it.each([
    { field: 'email', fields: { email: '', password: 's3cret-pass' } },
    { field: 'password', fields: { email: 'jane@example.com', password: '' } },
    { field: 'password', fields: { email: 'jane@example.com' } },
  ] as { field: string; fields: Record<string, string> }[])(
    'rejects a request without $field before asking the auth service',
    async ({ fields }) => {
      const { context } = submit(fields);

      const response = await POST(context);

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ type: 'bad-request' });
    },
  );
});

describe('signing in with single sign-on', () => {
  it('sends the user to Google with the callback address', async () => {
    const { context } = submit({ provider: 'google' });

    const response = await POST(context);

    expect(response.status).toBe(303);
    const target = new URL(response.headers.get('Location') ?? '');
    expect(target.origin + target.pathname).toBe(authUrl('/authorize'));
    expect(Object.fromEntries(target.searchParams)).toMatchObject({
      provider: 'google',
      redirect_to: 'http://localhost:4321/api/auth/callback/',
      prompt: 'select_account',
    });
  });

  it('rejects a provider that is not offered', async () => {
    const { context } = submit({ provider: 'facebook' });

    const response = await POST(context);

    expect(response.status).toBe(400);
  });
});
