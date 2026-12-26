// @vitest-environment node
import { http, HttpResponse } from 'msw';
import { server } from '@/__tests__/mock-server';
import { POST as login } from '@/pages/api/auth/login';
import { createBrowser } from './browser';
import { authError, session, SUPABASE } from './supabase-backend';

const credentials = { email: 'sam@example.com', password: 'secret-pass' };

const acceptPassword = () =>
  server.use(
    http.post(`${SUPABASE}/auth/v1/token`, () => HttpResponse.json(session())),
  );

const form = () => {
  const data = new FormData();
  data.set('email', credentials.email);
  data.set('password', credentials.password);
  return data;
};

describe('log in endpoint', () => {
  it.each([
    [
      'a browser form',
      new URLSearchParams(credentials).toString(),
      'application/x-www-form-urlencoded',
    ],
    ['JSON', JSON.stringify(credentials), 'application/json'],
    ['JSON sent as text', JSON.stringify(credentials), 'text/plain'],
    ['a multipart form', form(), undefined],
  ])('signs in from %s', async (_, body, contentType) => {
    acceptPassword();

    const response = await createBrowser().send(login, {
      path: '/api/auth/login',
      body,
      contentType,
    });

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/user-profile-setup');
  });

  it.each([
    ['nothing', '', 'text/plain'],
    ['broken JSON', '{', 'application/json'],
    ['an array', '[]', 'application/json'],
    ['plain words', 'hello', 'text/plain'],
    [
      'an empty password',
      'email=sam%40example.com&password=',
      'application/x-www-form-urlencoded',
    ],
  ])('rejects %s as a bad request', async (_, body, contentType) => {
    const response = await createBrowser().send(login, {
      path: '/api/auth/login',
      body,
      contentType,
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      type: 'bad-request',
    });
  });

  it('reports why the password was refused', async () => {
    server.use(
      http.post(`${SUPABASE}/auth/v1/token`, () =>
        authError('Invalid login credentials'),
      ),
    );

    const response = await createBrowser().postJson(
      login,
      '/api/auth/login',
      credentials,
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toMatchObject({
      message: 'Invalid login credentials',
    });
  });

  it('sends a Google sign in to the provider', async () => {
    const response = await createBrowser().postJson(login, '/api/auth/login', {
      provider: 'google',
    });

    const location = new URL(response.headers.get('Location') ?? '');
    expect(response.status).toBe(303);
    expect(location.pathname).toBe('/auth/v1/authorize');
    expect(location.searchParams.get('provider')).toBe('google');
    expect(location.searchParams.get('prompt')).toBe('select_account');
  });

  it('rejects an unknown provider', async () => {
    const response = await createBrowser().postJson(login, '/api/auth/login', {
      provider: 'other',
    });

    expect(response.status).toBe(400);
  });
});
