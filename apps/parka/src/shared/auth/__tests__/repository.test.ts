import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { UserId } from '../domain/models';
import { onAuthChange } from '../integration/auth-channel';
import {
  fetchAccounts,
  fetchAuth,
  logoutAccount,
  switchAccount,
} from '../integration/repository';
import {
  ADA,
  BOB,
  breakEndpoint,
  serveAccounts,
  server,
} from './account-server';

const bob = BOB.id as UserId;

const activeEmail = async () => {
  const auth = await fetchAuth();
  return auth.status === 'authenticated' ? auth.user.email : auth.status;
};

const emails = async () =>
  (await fetchAccounts()).items.map(({ email }) => email);

/** Counts what another tab hears until it is read. */
const listenAsOtherTab = () => {
  let heard = 0;
  const stop = onAuthChange(() => {
    heard += 1;
  });
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    stop();
    return heard;
  };
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('session of this browser', () => {
  it('tells who is signed in', async () => {
    serveAccounts();

    await expect(fetchAuth()).resolves.toEqual({
      status: 'authenticated',
      user: ADA,
    });
  });

  it('is signed out without a session', async () => {
    serveAccounts([]);

    await expect(fetchAuth()).resolves.toEqual({ status: 'unauthenticated' });
  });

  it('is signed out when the server cannot be reached', async () => {
    server.use(http.get('/api/auth/me/', () => HttpResponse.error()));

    await expect(fetchAuth()).resolves.toEqual({ status: 'unauthenticated' });
  });

  it('lists every signed-in account and the active one', async () => {
    serveAccounts();

    await expect(fetchAccounts()).resolves.toEqual({
      activeId: ADA.id,
      items: [
        { id: ADA.id, email: ADA.email, avatarUrl: null },
        { id: BOB.id, email: BOB.email, avatarUrl: null },
      ],
    });
  });

  it('switches the active account and tells other tabs', async () => {
    serveAccounts();
    const heard = listenAsOtherTab();

    await switchAccount(bob);

    await expect(activeEmail()).resolves.toBe(BOB.email);
    await expect(heard()).resolves.toBe(1);
  });

  it('keeps the account and stays quiet when switching fails', async () => {
    serveAccounts([ADA]);
    const heard = listenAsOtherTab();

    await expect(switchAccount(bob)).rejects.toThrow('Session expired');

    await expect(activeEmail()).resolves.toBe(ADA.email);
    await expect(heard()).resolves.toBe(0);
  });

  it.each([
    ['the active account', 'active', [BOB.email]],
    ['a chosen account', bob, [ADA.email]],
    ['every account', 'all', []],
  ] as const)('signs out %s', async (_, target, left) => {
    serveAccounts();
    const heard = listenAsOtherTab();

    await expect(logoutAccount(target)).resolves.toBe('/sign-in/');

    await expect(emails()).resolves.toEqual(left);
    await expect(heard()).resolves.toBe(1);
  });

  it.each([
    ['listing accounts', 'get', 'accounts', () => fetchAccounts()],
    ['signing out', 'post', 'logout', () => logoutAccount('active')],
  ] as const)(
    'fails with the server reason when %s breaks',
    async (_, method, path, call) => {
      serveAccounts();
      breakEndpoint(method, path);

      await expect(call()).rejects.toThrow('Server is down');
    },
  );
});
