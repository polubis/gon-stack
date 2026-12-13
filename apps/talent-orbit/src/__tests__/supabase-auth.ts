import type { APIContext } from 'astro';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const authUrl = (path: string) =>
  `${import.meta.env.PUBLIC_SUPABASE_URL}/auth/v1${path}`;

export const authServer = setupServer();

export const authUser = ({
  email = 'jane@example.com',
  metadata = {},
}: { email?: string | null; metadata?: Record<string, unknown> } = {}) => ({
  id: 'user-1',
  aud: 'authenticated',
  role: 'authenticated',
  email,
  user_metadata: metadata,
  app_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
});

export const session = () => ({
  access_token: 'access-token',
  refresh_token: 'refresh-token',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: authUser(),
});

export const authError = (message: string, status = 400) =>
  HttpResponse.json(
    { code: status, error_code: 'validation_failed', msg: message },
    { status },
  );

export const respondWithUser = (user: ReturnType<typeof authUser>) =>
  http.get(authUrl('/user'), () => HttpResponse.json(user));

const storageKey = () =>
  `sb-${new URL(import.meta.env.PUBLIC_SUPABASE_URL).hostname.split('.')[0]}-auth-token`;

const encodeCookie = (value: unknown) =>
  `base64-${Buffer.from(JSON.stringify(value)).toString('base64url')}`;

export const signedInCookie = () =>
  `${storageKey()}=${encodeCookie(session())}`;

export const codeVerifierCookie = () =>
  `${storageKey()}-code-verifier=${encodeCookie('code-verifier')}`;

export const apiContext = ({
  method = 'POST',
  url = 'http://localhost:4321/api/auth',
  cookie,
  body,
  headers = {},
}: {
  method?: string;
  url?: string;
  cookie?: string;
  body?: BodyInit;
  headers?: Record<string, string>;
} = {}) => {
  const setCookie = vi.fn();
  const context = {
    request: new Request(url, {
      method,
      body,
      headers: cookie ? { ...headers, Cookie: cookie } : headers,
    }),
    params: {},
    cookies: { set: setCookie },
  } as unknown as APIContext;

  /** Names of the cookies the endpoint stored (non-empty value). */
  const storedCookies = () =>
    setCookie.mock.calls
      .filter(([, value]) => value !== '')
      .map(([name]) => name as string);

  /** Names of the cookies the endpoint removed. */
  const clearedCookies = () =>
    setCookie.mock.calls
      .filter(([, value]) => value === '')
      .map(([name]) => name as string);

  return { context, storedCookies, clearedCookies };
};
