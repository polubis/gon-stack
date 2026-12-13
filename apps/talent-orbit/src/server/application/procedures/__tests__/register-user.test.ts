// @vitest-environment node
import { http, HttpResponse } from 'msw';

import {
  apiContext,
  authError,
  authServer,
  authUrl,
  session,
} from '@/__tests__/supabase-auth';
import { POST } from '@/pages/api/auth/register';

beforeAll(() => authServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => authServer.resetHandlers());
afterAll(() => authServer.close());

const submit = (fields: Record<string, string>) =>
  apiContext({ body: new URLSearchParams(fields) });

describe('creating an account', () => {
  it('registers the submitted email and redirects to the dashboard', async () => {
    const registered = vi.fn();
    authServer.use(
      http.post(authUrl('/signup'), async ({ request }) => {
        registered(await request.json());

        return HttpResponse.json(session());
      }),
    );
    const { context, storedCookies } = submit({
      email: 'new@example.com',
      password: 'password123',
      confirmPassword: 'password123',
      agreeToTerms: 'on',
    });

    const response = await POST(context);

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/dashboard/');
    expect(registered).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'new@example.com',
        password: 'password123',
      }),
    );
    expect(storedCookies()).toContain('sb-127-auth-token');
  });

  it('answers with the reason when the account cannot be created', async () => {
    authServer.use(
      http.post(authUrl('/signup'), () =>
        authError('User already registered', 422),
      ),
    );
    const { context } = submit({
      email: 'new@example.com',
      password: 'password123',
    });

    const response = await POST(context);

    expect(response.headers.get('Location')).toBeNull();
    expect(await response.json()).toMatchObject({
      message: 'User already registered',
    });
  });

  it.each(['email', 'password'])(
    'rejects a sign up without %s before asking the auth service',
    async (missing) => {
      const fields: Record<string, string> = {
        email: 'new@example.com',
        password: 'password123',
      };
      delete fields[missing];
      const { context } = submit(fields);

      const response = await POST(context);

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        type: 'bad-request',
        message: expect.stringContaining('Invalid request payload'),
      });
    },
  );
});
