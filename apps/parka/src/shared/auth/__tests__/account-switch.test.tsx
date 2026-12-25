import { screen, waitFor } from '@testing-library/react';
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
import { openPanel, resetAccountArea } from './account-app';
import {
  ADA,
  BOB,
  holdEndpoint,
  serveAccounts,
  server,
  stubPageLoads,
} from './account-server';

let pages: ReturnType<typeof stubPageLoads>;

const bob = () => screen.getByRole('radio', { name: /bob@parka.test/ });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  resetAccountArea();
  pages = stubPageLoads();
});
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
});
afterAll(() => server.close());

describe('switching accounts', () => {
  it('activates the chosen account and reloads onto the app', async () => {
    const session = serveAccounts();
    const user = await openPanel();

    await user.click(bob());

    await waitFor(() => expect(pages.assign).toHaveBeenCalledWith('/app/'));
    expect(session.activeId).toBe(BOB.id);
  });

  it('covers the screen while the switch is on its way', async () => {
    serveAccounts();
    const release = holdEndpoint('post', 'switch');
    const user = await openPanel();

    await user.click(bob());

    expect(screen.getByRole('status')).toHaveTextContent(
      'Przełączanie na bob@parka.test…',
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    release();
    await waitFor(() => expect(pages.assign).toHaveBeenCalled());
  });

  it('ignores a click on the account already in use', async () => {
    const session = serveAccounts();
    const user = await openPanel();

    await user.click(screen.getByRole('radio', { name: /ada@parka.test/ }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Ada' })).toBeInTheDocument();
    expect(session.activeId).toBe(ADA.id);
  });

  it('reports an expired account and stays on the current one', async () => {
    const session = serveAccounts();
    const user = await openPanel();
    session.accounts = [ADA];

    await user.click(bob());

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się przełączyć konta');
    expect(alert).toHaveTextContent('ACCOUNT_SWITCH_FAILED');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(pages.assign).not.toHaveBeenCalled();
    expect(session.activeId).toBe(ADA.id);
  });

  it('switches on retry from the error', async () => {
    const session = serveAccounts();
    const user = await openPanel();
    session.accounts = [ADA];
    await user.click(bob());
    await screen.findByRole('alert');

    session.accounts = [ADA, BOB];
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    await waitFor(() => expect(pages.assign).toHaveBeenCalledWith('/app/'));
    expect(session.activeId).toBe(BOB.id);
  });

  it('dismisses the switch error', async () => {
    const session = serveAccounts();
    const user = await openPanel();
    session.accounts = [ADA];
    await user.click(bob());
    await screen.findByRole('alert');

    await user.click(screen.getByRole('button', { name: 'Zamknij' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
