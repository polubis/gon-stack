import { http, HttpResponse } from 'msw';
import { server } from '@/__tests__/mock-server';
import { POST as login } from '@/pages/api/auth/login';
import type { createBrowser } from './browser';

export const SUPABASE = 'http://127.0.0.1:54321';

export const user = {
  id: 'user-1',
  aud: 'authenticated',
  email: 'sam@example.com',
  user_metadata: {},
};

export const session = () => ({
  access_token: 'access-token',
  refresh_token: 'refresh-token',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user,
});

export const authError = (msg: string, status = 400) =>
  HttpResponse.json({ code: status, msg }, { status });

export const signIn = async (
  browser: ReturnType<typeof createBrowser>,
  account: object = user,
) => {
  server.use(
    http.post(`${SUPABASE}/auth/v1/token`, () => HttpResponse.json(session())),
    http.get(`${SUPABASE}/auth/v1/user`, () => HttpResponse.json(account)),
  );
  await browser.postJson(login, '/api/auth/login', {
    email: 'sam@example.com',
    password: 'secret-pass',
  });
};
