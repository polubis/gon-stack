import { render, renderHook, screen, waitFor } from '@testing-library/react';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {
  readFilterMemory,
  writeFilterMemory,
} from '@/shared/filter-memory/integration/storage';
import { useRememberedField } from '@/shared/form-memory/presentation/use-remembered-field';
import { announceAuthChange } from '../integration/auth-channel';
import { AuthProvider } from '../presentation/context';
import { withAuth } from '../presentation/with-auth';
import {
  ADA,
  BOB,
  removePush,
  serveAccounts,
  server,
  stubPageLoads,
  stubPush,
} from './account-server';

let pages: ReturnType<typeof stubPageLoads>;

const Page = () => <h1>Panel</h1>;
const Guarded = withAuth(Page, {
  fallback: <h1>Wylogowano</h1>,
  minCheckMs: 0,
});

const openTab = async (heading = 'Panel') => {
  const tab = render(
    <AuthProvider>
      <Guarded />
    </AuthProvider>,
  );
  await screen.findByRole('heading', { name: heading });
  return tab;
};

const useMerchant = () => useRememberedField({ key: 'merchant' });

/** What the previous user left behind on this device. */
const leaveTraces = () => {
  renderHook(useMerchant).result.current.remember('Sklep Ady');
  writeFilterMemory('finance', { q: 'apteka' });
};

const traces = () => ({
  merchant: renderHook(useMerchant).result.current.recalled,
  filter: readFilterMemory('finance').get('q'),
});

const focusTab = () => document.dispatchEvent(new Event('visibilitychange'));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  pages = stubPageLoads();
});
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
  removePush();
});
afterAll(() => server.close());

describe('shared browser', () => {
  it('keeps what the same account left on the device', async () => {
    serveAccounts([ADA]);
    (await openTab()).unmount();
    leaveTraces();
    const push = stubPush();

    await openTab();

    expect(traces()).toEqual({ merchant: 'Sklep Ady', filter: 'apteka' });
    expect(push.subscribed()).toBe(true);
  });

  it('forgets it all when another account signs in', async () => {
    serveAccounts([ADA]);
    (await openTab()).unmount();
    leaveTraces();
    const push = stubPush();

    serveAccounts([BOB]);
    await openTab();

    expect(traces()).toEqual({ merchant: null, filter: null });
    expect(push.subscribed()).toBe(false);
  });

  it('forgets leftovers of an unknown earlier session', async () => {
    leaveTraces();
    serveAccounts([BOB]);

    await openTab();

    expect(traces()).toEqual({ merchant: null, filter: null });
  });

  it('still forgets forms when push cannot be reached', async () => {
    leaveTraces();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistration: async () => {
          throw new Error('no worker');
        },
      },
    });
    serveAccounts([BOB]);

    await openTab();

    expect(traces()).toEqual({ merchant: null, filter: null });
  });

  it('keeps everything through a signed-out visit', async () => {
    serveAccounts([ADA]);
    (await openTab()).unmount();
    leaveTraces();

    serveAccounts([]);
    (await openTab('Wylogowano')).unmount();
    serveAccounts([ADA]);
    await openTab();

    expect(traces()).toEqual({ merchant: 'Sklep Ady', filter: 'apteka' });
  });
});

describe('open tab', () => {
  it('locks itself when another tab signs out', async () => {
    const session = serveAccounts([ADA]);
    await openTab();

    session.activeId = null;
    announceAuthChange();

    expect(
      await screen.findByRole('heading', { name: 'Wylogowano' }),
    ).toBeVisible();
  });

  it('locks itself on focus after the session expired', async () => {
    const session = serveAccounts([ADA]);
    await openTab();

    session.activeId = null;
    focusTab();

    expect(
      await screen.findByRole('heading', { name: 'Wylogowano' }),
    ).toBeVisible();
  });

  it('unlocks itself when another tab signs in', async () => {
    const session = serveAccounts([ADA], null);
    await openTab('Wylogowano');

    session.activeId = ADA.id;
    announceAuthChange();

    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeVisible();
  });

  it.each([
    ['another tab switches accounts', announceAuthChange],
    ['it regains focus as someone else', focusTab],
  ])('reloads when %s', async (_, happen) => {
    const session = serveAccounts();
    await openTab();

    session.activeId = BOB.id;
    happen();

    await waitFor(() => expect(pages.reload).toHaveBeenCalledOnce());
  });
});
