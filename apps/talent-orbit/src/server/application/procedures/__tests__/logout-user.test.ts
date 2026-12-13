// @vitest-environment node
import { http, HttpResponse } from 'msw';

import {
  apiContext,
  authError,
  authServer,
  authUrl,
  signedInCookie,
} from '@/__tests__/supabase-auth';
import { POST } from '@/pages/api/auth/logout';

beforeAll(() => authServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => authServer.resetHandlers());
afterAll(() => authServer.close());

describe('signing out', () => {
  it('ends the session and returns to sign in', async () => {
    authServer.use(
      http.post(
        authUrl('/logout'),
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    const { context, clearedCookies } = apiContext({
      cookie: signedInCookie(),
    });

    const response = await POST(context);

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/sign-in/');
    expect(clearedCookies()).toContain('sb-127-auth-token');
  });

  it('returns to sign in when there is no session', async () => {
    const { context } = apiContext();

    const response = await POST(context);

    expect(response.headers.get('Location')).toBe('/sign-in/');
  });

  it('answers with the reason when the auth service fails', async () => {
    authServer.use(
      http.post(authUrl('/logout'), () => authError('Sign out failed', 500)),
    );
    const { context } = apiContext({ cookie: signedInCookie() });

    const response = await POST(context);

    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ message: 'Sign out failed' });
  });
});
