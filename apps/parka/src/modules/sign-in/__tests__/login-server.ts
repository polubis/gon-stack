import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const ACCOUNT = { email: 'ada@parka.test', password: 'secret1' };

export const server = setupServer();

export const redirect = () =>
  new HttpResponse(null, { status: 302, headers: { Location: '/app/' } });

export const rejection = (message: string) =>
  HttpResponse.json({ code: 400, type: 'bad-request', message });

/** A login endpoint that only lets `ACCOUNT` in and counts the attempts. */
export const serveLogin = ({ held = false } = {}) => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const login = { attempts: 0, release: () => release() };
  server.use(
    http.post('/api/auth/login/', async ({ request }) => {
      login.attempts += 1;
      const body = (await request.json()) as typeof ACCOUNT;
      if (held) await gate;
      return body.email === ACCOUNT.email && body.password === ACCOUNT.password
        ? redirect()
        : rejection('Invalid login credentials');
    }),
  );
  return login;
};

export const answerLogin = (respond: () => Response) =>
  server.use(http.post('/api/auth/login/', respond));
