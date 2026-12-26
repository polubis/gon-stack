import { HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { onAuthChange } from '@/shared/auth/integration/auth-channel';
import type { Credentials } from '@/shared/auth/domain/models';
import { signUp } from '../integration/repository';
import {
  TAKEN_EMAIL,
  answerRegister,
  redirect,
  rejection,
  serveRegister,
  server,
} from './register-server';

const credentials = {
  email: 'ada@parka.test',
  password: 'secret1',
} as Credentials;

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

describe('registering against the server', () => {
  it('asks to confirm the address of a new account', async () => {
    serveRegister();

    await expect(signUp(credentials)).resolves.toEqual({
      status: 'pending-confirmation',
    });
  });

  it('signs straight in when no confirmation is needed', async () => {
    serveRegister({ success: redirect });

    await expect(signUp(credentials)).resolves.toEqual({
      status: 'redirected',
    });
  });

  it('tells other tabs when the new account is signed in', async () => {
    serveRegister({ success: redirect });

    await expect(otherTabHears(() => signUp(credentials))).resolves.toBe(true);
  });

  it('keeps other tabs quiet while the address awaits confirmation', async () => {
    serveRegister();

    await expect(otherTabHears(() => signUp(credentials))).resolves.toBe(false);
  });

  it('passes on why the server refused', async () => {
    serveRegister();

    await expect(
      signUp({ ...credentials, email: TAKEN_EMAIL as Credentials['email'] }),
    ).resolves.toEqual({
      status: 'rejected',
      message: 'Nie można założyć konta na te dane.',
    });
  });

  it('gives a generic reason when the server names none', async () => {
    answerRegister(() => rejection());

    await expect(signUp(credentials)).resolves.toEqual({
      status: 'rejected',
      message: 'Serwer odrzucił żądanie. Spróbuj ponownie.',
    });
  });

  it('fails when the answer is not readable', async () => {
    answerRegister(() => new HttpResponse('Bad gateway', { status: 502 }));

    await expect(signUp(credentials)).rejects.toThrow();
  });

  it('fails when the network is down', async () => {
    answerRegister(() => HttpResponse.error());

    await expect(signUp(credentials)).rejects.toThrow();
  });
});
