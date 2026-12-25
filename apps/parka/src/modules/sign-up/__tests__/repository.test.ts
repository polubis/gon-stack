import { HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Credentials } from '../domain/models';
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

  it('passes on why the server refused', async () => {
    serveRegister();

    await expect(
      signUp({ ...credentials, email: TAKEN_EMAIL as Credentials['email'] }),
    ).resolves.toEqual({
      status: 'rejected',
      message: 'User already registered',
    });
  });

  it('gives a generic reason when the server names none', async () => {
    answerRegister(() => rejection());

    await expect(signUp(credentials)).resolves.toEqual({
      status: 'rejected',
      message: 'Sign-up failed. Try again.',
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
