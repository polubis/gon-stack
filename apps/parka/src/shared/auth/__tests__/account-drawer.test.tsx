import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
import { Provider as OverlayNavProvider } from '@/shared/navigation/overlay-nav/presentation/context';
import { NavSlot } from '@/shared/navigation/overlay-nav/presentation/nav-slot';
import { registerNavigator } from '@/shared/router/navigation';
import { OPEN_TOUR_EVENT } from '@/shared/walkthrough/configuration/constraints';
import { AccountDrawer } from '../presentation/account-drawer';
import { AccountMenu } from '../presentation/account-menu';
import { AuthProvider } from '../presentation/context';
import { setProfileSummary } from '../presentation/profile-summary';
import { setUnreadSummary } from '../presentation/unread-summary';
import { openPanel, renderAccountArea, resetAccountArea } from './account-app';
import {
  ADA,
  BOB,
  breakEndpoint,
  holdEndpoint,
  serveAccounts,
  server,
} from './account-server';

const drawerGone = () =>
  waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

const account = (index: number) => ({
  ...BOB,
  id: `00000000-0000-4000-8000-00000000000${index}`,
  email: `user${index}@parka.test`,
});

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(resetAccountArea);
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('account drawer', () => {
  it('shows who is signed in and lets them edit the profile', async () => {
    serveAccounts();

    await openPanel();

    const drawer = screen.getByRole('dialog', { name: 'Ada' });
    expect(drawer).toHaveTextContent('ada@parka.test');
    expect(
      within(drawer).getByRole('button', { name: 'Edytuj profil' }),
    ).toBeVisible();
    expect(window.location.search).toBe('?modal=account');
  });

  it('titles the drawer with the e-mail when there is no name', async () => {
    serveAccounts([BOB]);

    await openPanel();

    expect(
      screen.getByRole('dialog', { name: 'bob@parka.test' }),
    ).toBeVisible();
  });

  it('shows the chosen profile name over the login one', async () => {
    serveAccounts();
    setProfileSummary({ name: 'Ada Lovelace' });

    await openPanel();

    expect(screen.getByRole('dialog', { name: 'Ada Lovelace' })).toBeVisible();
  });

  it('lists the accounts with the active one checked', async () => {
    serveAccounts();

    await openPanel();

    expect(screen.getByRole('radio', { name: /ada@parka.test/ })).toBeChecked();
    expect(
      screen.getByRole('radio', { name: /bob@parka.test/ }),
    ).not.toBeChecked();
  });

  it('shows the freshly chosen picture on the active account', async () => {
    serveAccounts();
    setProfileSummary({ avatarUrl: 'http://cdn/new.webp' });

    await openPanel();

    const row = screen.getByRole('radio', { name: /ada@parka.test/ });
    expect(within(row).getByRole('presentation')).toHaveAttribute(
      'src',
      'http://cdn/new.webp',
    );
  });

  it('falls back to the initial when a picture cannot load', async () => {
    serveAccounts([ADA, { ...BOB, avatarUrl: 'http://cdn/gone.webp' }]);
    await openPanel();
    const row = screen.getByRole('radio', { name: /bob@parka.test/ });

    fireEvent.error(within(row).getByRole('presentation'));

    expect(within(row).queryByRole('presentation')).not.toBeInTheDocument();
    expect(row).toHaveTextContent('B');
  });

  it('shows a loading state until the accounts arrive', async () => {
    serveAccounts();
    const release = holdEndpoint('get', 'accounts');
    const user = userEvent.setup();
    renderAccountArea();

    await user.click(await screen.findByRole('button', { name: /^Konto: / }));
    expect(
      screen.getByRole('status', { name: 'Wczytywanie kont' }),
    ).toBeVisible();

    release();
    expect(
      await screen.findByRole('radiogroup', { name: 'Zalogowane konta' }),
    ).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('explains a failed account list and loads it on retry', async () => {
    serveAccounts();
    breakEndpoint('get', 'accounts');
    const user = userEvent.setup();
    renderAccountArea();
    await user.click(await screen.findByRole('button', { name: /^Konto: / }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się wczytać kont');
    expect(alert).toHaveTextContent('ACCOUNTS_LOAD_FAILED');

    serveAccounts();
    await user.click(
      within(alert).getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(
      await screen.findByRole('radio', { name: /bob@parka.test/ }),
    ).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('offers to add another account', async () => {
    serveAccounts();

    await openPanel();

    const add = screen.getByRole('link', { name: 'Dodaj konto' });
    expect(add).toHaveAttribute('href', '/sign-in/');
    expect(add).toHaveAttribute('aria-disabled', 'false');
  });

  it('blocks adding once five accounts are signed in', async () => {
    serveAccounts([1, 2, 3, 4, 5].map(account));

    await openPanel();

    expect(screen.getByRole('link', { name: 'Limit kont: 5' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(
      screen.queryByRole('link', { name: 'Dodaj konto' }),
    ).not.toBeInTheDocument();
  });

  it('offers signing out everywhere only with several accounts', async () => {
    serveAccounts([ADA]);

    await openPanel();

    expect(
      screen.getByRole('button', { name: 'Wyloguj to konto' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Wyloguj ze wszystkich' }),
    ).not.toBeInTheDocument();
  });

  it('shows the unread count beside notifications, capped at 9+', async () => {
    serveAccounts();
    setUnreadSummary(12);

    await openPanel();

    const link = screen.getByRole('link', { name: /Powiadomienia/ });
    expect(link).toHaveAttribute('href', '/app/notifications/');
    expect(link).toHaveTextContent('Nieprzeczytane: 9+');
  });

  it.each([
    [/Powiadomienia/, '/app/notifications/'],
    ['Ustawienia', '/app/settings/'],
  ])('closes itself and goes to %s', async (name, path) => {
    serveAccounts();
    const push = vi.fn();
    const user = await openPanel();
    registerNavigator({ push, replace: vi.fn() });

    await user.click(screen.getByRole('link', { name }));

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(push.mock.calls[0]![0]).toBe(path);
    await drawerGone();
  });

  it('leaves a ctrl+click on a link to the browser', async () => {
    serveAccounts();
    const push = vi.fn();
    const user = await openPanel();
    registerNavigator({ push, replace: vi.fn() });

    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: 'Ustawienia' }));
    await user.keyboard('{/Control}');

    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Ada' })).toBeInTheDocument();
  });

  it('closes itself and launches the app tour', async () => {
    serveAccounts();
    const opened = vi.fn();
    window.addEventListener(OPEN_TOUR_EVENT, opened, { once: true });
    const user = await openPanel();

    await user.click(
      screen.getByRole('button', { name: 'Przewodnik po aplikacji' }),
    );

    await waitFor(() => expect(opened).toHaveBeenCalledOnce());
    await drawerGone();
  });

  it('stacks the profile editor on top of itself', async () => {
    serveAccounts();
    const user = await openPanel();

    await user.click(screen.getByRole('button', { name: 'Edytuj profil' }));

    expect(window.location.search).toBe('?modal=account&modal=profile');
    expect(screen.getByRole('dialog', { name: 'Ada' })).toBeInTheDocument();
  });

  it.each([
    [
      'Escape',
      (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}'),
    ],
    [
      'the close button',
      (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByRole('button', { name: 'Zamknij' })),
    ],
    ['browser Back', async () => window.history.back()],
  ])('closes on %s', async (_, close) => {
    serveAccounts();
    const user = await openPanel();

    await close(user);

    await drawerGone();
    expect(window.location.search).toBe('');
  });

  it('reopens from a deep link', async () => {
    serveAccounts();
    window.history.replaceState(null, '', '/app/?modal=account');

    renderAccountArea();

    expect(await screen.findByRole('dialog', { name: 'Ada' })).toBeVisible();
  });

  it('opens from the keyboard', async () => {
    serveAccounts();
    const user = userEvent.setup();
    renderAccountArea();
    await screen.findByRole('button', { name: /^Konto: / });

    await user.tab();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('dialog', { name: 'Ada' })).toBeVisible();
  });

  it('hides the bottom nav while it is open', async () => {
    serveAccounts();
    render(
      <AuthProvider>
        <OverlayNavProvider>
          <NavSlot placement="bottom">
            <nav aria-label="Nawigacja dolna">
              <AccountMenu placement="bottom" />
            </nav>
          </NavSlot>
          <AccountDrawer />
        </OverlayNavProvider>
      </AuthProvider>,
    );

    await userEvent.click(
      await screen.findByRole('button', { name: /^Konto: / }),
    );
    await screen.findByRole('dialog', { name: 'Ada' });

    await waitFor(() =>
      expect(
        screen.queryByRole('navigation', { name: 'Nawigacja dolna' }),
      ).not.toBeInTheDocument(),
    );
  });
});
