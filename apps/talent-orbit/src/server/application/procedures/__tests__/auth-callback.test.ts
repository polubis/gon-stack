// @vitest-environment node
import { http, HttpResponse } from 'msw';

import {
  apiContext,
  authError,
  authServer,
  authUrl,
  codeVerifierCookie,
  session,
} from '@/__tests__/supabase-auth';
import { GET } from '@/pages/api/auth/callback';

beforeAll(() => authServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => authServer.resetHandlers());
afterAll(() => authServer.close());

const returnFromProvider = (query: string) =>
  apiContext({
    method: 'GET',
    url: `http://localhost:4321/api/auth/callback/${query}`,
    cookie: codeVerifierCookie(),
  });

describe('returning from single sign-on', () => {
  it('exchanges the code and opens the dashboard signed in', async () => {
    const exchanged = vi.fn();
    authServer.use(
      http.post(authUrl('/token'), async ({ request }) => {
        exchanged(await request.json());

        return HttpResponse.json(session());
      }),
    );
    const { context, storedCookies } = returnFromProvider('?code=abc');

    const response = await GET(context);

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/dashboard/');
    expect(exchanged).toHaveBeenCalledWith(
      expect.objectContaining({ auth_code: 'abc' }),
    );
    expect(storedCookies()).toContain('sb-127-auth-token');
  });

  it('answers with the reason when the code is refused', async () => {
    authServer.use(
      http.post(authUrl('/token'), () => authError('Code expired')),
    );
    const { context } = returnFromProvider('?code=abc');

    const response = await GET(context);

    expect(response.headers.get('Location')).toBeNull();
    expect(await response.json()).toMatchObject({ message: 'Code expired' });
  });

  it('rejects a callback without a code', async () => {
    const { context } = returnFromProvider('');

    const response = await GET(context);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ type: 'bad-request' });
  });
});
