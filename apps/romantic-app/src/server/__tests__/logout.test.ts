// @vitest-environment node
import { http, HttpResponse } from 'msw';
import { server } from '@/__tests__/mock-server';
import { POST as logout } from '@/pages/api/auth/logout';
import { GET as questions } from '@/pages/api/config/user-profile';
import { createBrowser } from './browser';
import { authError, signIn, SUPABASE } from './supabase-backend';

const logOut = (browser = createBrowser()) =>
  browser.send(logout, { path: '/api/auth/logout' });

describe('log out endpoint', () => {
  it('returns to log in without a session', async () => {
    const response = await logOut();

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/login');
  });

  it('ends the session', async () => {
    const browser = createBrowser();
    await signIn(browser);
    server.use(
      http.post(
        `${SUPABASE}/auth/v1/logout`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );

    await logOut(browser);
    const after = await browser.send(questions, {
      path: '/api/config/user-profile',
      method: 'GET',
    });

    expect(after.status).toBe(401);
  });

  it('reports a failed sign out', async () => {
    const browser = createBrowser();
    await signIn(browser);
    server.use(
      http.post(`${SUPABASE}/auth/v1/logout`, () =>
        authError('Sign out failed', 500),
      ),
    );

    const response = await logOut(browser);

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toMatchObject({
      message: 'Sign out failed',
    });
  });
});
