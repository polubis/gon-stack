import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Credentials } from '../domain/models';
import { signIn } from '../integration/repository';
import { onAuthChange } from '@/shared/auth/integration/auth-channel';

const credentials = {
  email: 'ada@example.com',
  password: 'secret-pass-1',
} as Credentials;

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const redirect = () =>
  new HttpResponse(null, { status: 302, headers: { Location: '/app/' } });

describe('sign in repository', () => {
  it('sends credentials as json', async () => {
    let body: unknown;
    let contentType: string | null = null;
    server.use(
      http.post('/api/auth/login/', async ({ request }) => {
        body = await request.json();
        contentType = request.headers.get('Content-Type');
        return redirect();
      }),
    );

    await signIn(credentials);

    expect(body).toEqual(credentials);
    expect(contentType).toBe('application/json');
  });

  it('reports a redirect on success', async () => {
    server.use(http.post('/api/auth/login/', redirect));

    await expect(signIn(credentials)).resolves.toEqual({
      status: 'redirected',
    });
  });

  it('tells other tabs when sign in succeeds', async () => {
    server.use(http.post('/api/auth/login/', redirect));
    const heard = new Promise<void>((resolve) => {
      const stop = onAuthChange(() => {
        stop();
        resolve();
      });
    });

    await signIn(credentials);

    await expect(heard).resolves.toBeUndefined();
  });

  it('keeps the rejection message from the server', async () => {
    server.use(
      http.post('/api/auth/login/', () =>
        HttpResponse.json({
          code: 400,
          type: 'bad-request',
          message: 'Wrong password',
        }),
      ),
    );

    await expect(signIn(credentials)).resolves.toEqual({
      status: 'rejected',
      message: 'Wrong password',
    });
  });

  it('fails when the response is not json', async () => {
    server.use(
      http.post(
        '/api/auth/login/',
        () => new HttpResponse('Bad gateway', { status: 502 }),
      ),
    );

    await expect(signIn(credentials)).rejects.toThrow();
  });

  it('fails when the network is down', async () => {
    server.use(http.post('/api/auth/login/', () => HttpResponse.error()));

    await expect(signIn(credentials)).rejects.toThrow();
  });
});
