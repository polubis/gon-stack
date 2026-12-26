// @vitest-environment node
import { http, HttpResponse } from 'msw';
import { server } from '@/__tests__/mock-server';
import { POST as register } from '@/pages/api/auth/register';
import { createBrowser } from './browser';
import { authError, session, SUPABASE } from './supabase-backend';

const account = { email: 'sam@example.com', password: 'secret-pass' };

const signUp = (body: unknown) =>
  createBrowser().postJson(register, '/api/auth/register', body);

describe('register endpoint', () => {
  it('moves a new account to profile setup', async () => {
    server.use(
      http.post(`${SUPABASE}/auth/v1/signup`, () =>
        HttpResponse.json(session()),
      ),
    );

    const response = await signUp(account);

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/user-profile-setup');
  });

  it.each([
    ['email', { password: account.password }],
    ['password', { email: account.email }],
  ])('names the missing %s', async (field, body) => {
    const response = await signUp(body);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      message: expect.stringContaining(field),
    });
  });

  it('reports why the account was refused', async () => {
    server.use(
      http.post(`${SUPABASE}/auth/v1/signup`, () =>
        authError('User already registered', 422),
      ),
    );

    const response = await signUp(account);

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toMatchObject({
      message: 'User already registered',
    });
  });
});
