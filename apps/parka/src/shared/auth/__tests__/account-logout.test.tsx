import { fireEvent, screen, waitFor, within } from '@testing-library/react';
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
import { openPanel, renderAccountArea, resetAccountArea } from './account-app';
import {
  ADA,
  BOB,
  breakEndpoint,
  holdEndpoint,
  removePush,
  serveAccounts,
  server,
  stubPageLoads,
  stubPush,
} from './account-server';

let pages: ReturnType<typeof stubPageLoads>;

const ONE = 'Wylogować to konto?';
const ALL = 'Wylogować ze wszystkich kont?';

const askToSignOut = async (entry = 'Wyloguj to konto') => {
  const user = await openPanel();
  await user.click(screen.getByRole('button', { name: entry }));
  const dialog = within(
    await screen.findByRole('dialog', {
      name: entry === 'Wyloguj to konto' ? ONE : ALL,
    }),
  );
  return {
    user,
    confirm: dialog.getByRole('button', { name: 'Wyloguj' }),
    cancel: dialog.getByRole('button', { name: 'Anuluj' }),
  };
};

const confirmationGone = () =>
  waitFor(() =>
    expect(screen.queryByRole('dialog', { name: ONE })).not.toBeInTheDocument(),
  );

const leftForSignIn = () =>
  waitFor(() => expect(pages.assign).toHaveBeenCalledWith('/sign-in/'));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  resetAccountArea();
  pages = stubPageLoads();
});
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
  removePush();
});
afterAll(() => server.close());

describe('signing out', () => {
  it('names the account and waits for the confirmation', async () => {
    const session = serveAccounts();

    await askToSignOut();

    expect(
      screen.getByRole('dialog', { name: ONE }),
    ).toHaveAccessibleDescription(/ada@parka\.test/);
    expect(session.signedInIds()).toEqual([ADA.id, BOB.id]);
  });

  it('signs out only the active account and leaves for sign in', async () => {
    const session = serveAccounts();
    const { user, confirm } = await askToSignOut();

    await user.click(confirm);

    await leftForSignIn();
    expect(session.signedInIds()).toEqual([BOB.id]);
  });

  it('signs out every account after a separate warning', async () => {
    const session = serveAccounts();
    const { user, confirm } = await askToSignOut('Wyloguj ze wszystkich');
    expect(
      screen.getByRole('dialog', { name: ALL }),
    ).toHaveAccessibleDescription(/Wszystkie konta/);

    await user.click(confirm);

    await leftForSignIn();
    expect(session.signedInIds()).toEqual([]);
  });

  it.each(['Anuluj', 'Escape'])(
    'keeps the session and the drawer on %s',
    async (way) => {
      const session = serveAccounts();
      const { user, cancel } = await askToSignOut();

      if (way === 'Anuluj') await user.click(cancel);
      else await user.keyboard('{Escape}');

      await confirmationGone();
      expect(screen.getByRole('dialog', { name: 'Ada' })).toBeInTheDocument();
      expect(session.signedInIds()).toEqual([ADA.id, BOB.id]);
      expect(pages.assign).not.toHaveBeenCalled();
    },
  );

  it('cannot be interrupted while it is on its way', async () => {
    serveAccounts();
    const release = holdEndpoint('post', 'logout');
    const { user, confirm, cancel } = await askToSignOut();

    await user.click(confirm);
    await user.keyboard('{Escape}');

    expect(confirm).toBeDisabled();
    expect(cancel).toBeDisabled();
    expect(screen.getByRole('dialog', { name: ONE })).toBeInTheDocument();
    release();
    await leftForSignIn();
  });

  it('restores the confirmation from a deep link', async () => {
    serveAccounts();
    window.history.replaceState(null, '', '/app/?modal=account&modal=logout');

    renderAccountArea();

    expect(await screen.findByRole('dialog', { name: ONE })).toBeVisible();
  });

  it('reports a failure and signs out on retry', async () => {
    serveAccounts();
    breakEndpoint('post', 'logout');
    const { user, confirm } = await askToSignOut();

    await user.click(confirm);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się wylogować');
    expect(alert).toHaveTextContent('ACCOUNT_LOGOUT_FAILED');
    await confirmationGone();
    expect(pages.assign).not.toHaveBeenCalled();

    const session = serveAccounts();
    // The drawer is modal and jsdom loads no CSS to re-enable the toast.
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    await leftForSignIn();
    expect(session.signedInIds()).toEqual([BOB.id]);
  });

  it('stops this device from receiving notifications', async () => {
    serveAccounts();
    const { user, confirm } = await askToSignOut();
    const push = stubPush();

    await user.click(confirm);

    await leftForSignIn();
    expect(push.subscribed()).toBe(false);
  });

  it('keeps notifications on when signing out fails', async () => {
    serveAccounts();
    breakEndpoint('post', 'logout');
    const { user, confirm } = await askToSignOut();
    const push = stubPush();

    await user.click(confirm);

    await screen.findByRole('alert');
    expect(push.subscribed()).toBe(true);
  });
});
