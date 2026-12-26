import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const TAKEN_EMAIL = 'taken@parka.test';

export const server = setupServer();

export const redirect = () =>
  new HttpResponse(null, { status: 302, headers: { Location: '/app/' } });

export const confirmationNeeded = () =>
  HttpResponse.json({ code: 200, ok: true });

export const rejection = (message?: string) =>
  HttpResponse.json({ code: 400, type: 'bad-request', message });

/** A register endpoint that refuses `TAKEN_EMAIL` and counts the attempts. */
export const serveRegister = ({
  success = confirmationNeeded,
  held = false,
}: { success?: () => Response; held?: boolean } = {}) => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const register = { attempts: 0, release: () => release() };
  server.use(
    http.post('/api/auth/register/', async ({ request }) => {
      register.attempts += 1;
      const { email } = (await request.json()) as { email: string };
      if (held) await gate;
      return email === TAKEN_EMAIL
        ? rejection('Unable to sign up with these details')
        : success();
    }),
  );
  return register;
};

export const answerRegister = (respond: () => Response) =>
  server.use(http.post('/api/auth/register/', respond));
