// @vitest-environment node
import { http, HttpResponse } from 'msw';
import { server } from '@/__tests__/mock-server';
import { POST as login } from '@/pages/api/auth/login';
import { GET as callback } from '@/pages/api/auth/callback';
import { createBrowser } from './browser';
import { authError, session, SUPABASE } from './supabase-backend';

const comeBack = (browser: ReturnType<typeof createBrowser>, query: string) =>
  browser.send(callback, {
    path: `/api/auth/callback${query}`,
    method: 'GET',
  });

const startGoogleSignIn = async () => {
  const browser = createBrowser();
  await browser.postJson(login, '/api/auth/login', { provider: 'google' });
  return browser;
};

describe('sign in callback endpoint', () => {
  it('finishes a sign in started in this browser', async () => {
    const browser = await startGoogleSignIn();
    server.use(
      http.post(`${SUPABASE}/auth/v1/token`, () =>
        HttpResponse.json(session()),
      ),
    );

    const response = await comeBack(browser, '?code=abc');

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/user-profile-setup');
  });

  it('requires a code', async () => {
    const response = await comeBack(createBrowser(), '');

    expect(response.status).toBe(400);
  });

  it('refuses a code from another browser', async () => {
    const response = await comeBack(createBrowser(), '?code=abc');

    expect(response.status).toBe(500);
  });

  it('reports a refused code', async () => {
    const browser = await startGoogleSignIn();
    server.use(
      http.post(`${SUPABASE}/auth/v1/token`, () => authError('Code expired')),
    );

    const response = await comeBack(browser, '?code=old');

    await expect(response.json()).resolves.toMatchObject({
      code: 500,
      message: 'Code expired',
    });
  });
});
