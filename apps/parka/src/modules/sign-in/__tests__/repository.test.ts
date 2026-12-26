import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { HttpResponse } from 'msw';
import { onAuthChange } from '@/shared/auth/integration/auth-channel';
import type { Credentials } from '@/shared/auth/domain/models';
import { signIn } from '../integration/repository';
import { ACCOUNT, answerLogin, serveLogin, server } from './login-server';

const credentials = ACCOUNT as Credentials;
const wrong = { ...ACCOUNT, password: 'not-mine' } as Credentials;

/** Resolves `true` when another tab is told about an account change. */
const otherTabHears = (action: () => Promise<unknown>) =>
  new Promise<boolean>((resolve) => {
    const stop = onAuthChange(() => done(true));
    const done = (heard: boolean) => {
      stop();
      resolve(heard);
    };
    void action().then(() => setTimeout(() => done(false), 50));
  });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('signing in against the server', () => {
  it('lets the account owner in', async () => {
    serveLogin();

    await expect(signIn(credentials)).resolves.toEqual({
      status: 'redirected',
    });
  });

  it('passes on why the server refused', async () => {
    serveLogin();

    await expect(signIn(wrong)).resolves.toEqual({
      status: 'rejected',
      message: 'Błędny e-mail lub hasło.',
    });
  });

  it('gives a generic reason when the server names none', async () => {
    answerLogin(() => HttpResponse.json({ code: 303, location: '/' }));

    await expect(signIn(credentials)).resolves.toEqual({
      status: 'rejected',
      message: 'Serwer odrzucił żądanie. Spróbuj ponownie.',
    });
  });

  it('tells other tabs about a successful sign in', async () => {
    serveLogin();

    await expect(otherTabHears(() => signIn(credentials))).resolves.toBe(true);
  });

  it('keeps other tabs quiet after a refused sign in', async () => {
    serveLogin();

    await expect(otherTabHears(() => signIn(wrong))).resolves.toBe(false);
  });

  it('fails when the answer is not readable', async () => {
    answerLogin(() => new HttpResponse('Bad gateway', { status: 502 }));

    await expect(signIn(credentials)).rejects.toThrow();
  });

  it('fails when the network is down', async () => {
    answerLogin(() => HttpResponse.error());

    await expect(signIn(credentials)).rejects.toThrow();
  });
});
