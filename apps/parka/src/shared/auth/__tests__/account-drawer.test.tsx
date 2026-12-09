import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { APP_ROUTER } from '@/shared/router/routes';
import { OPEN_TOUR_EVENT } from '@/shared/walkthrough/configuration/constraints';
import { Provider as OverlayNavProvider } from '@/shared/navigation/overlay-nav/presentation/context';
import { NavSlot } from '@/shared/navigation/overlay-nav/presentation/nav-slot';
import { AccountDrawer } from '../presentation/account-drawer';
import { AccountMenu } from '../presentation/account-menu';
import { registerNavigator } from '@/shared/router/navigation';
import { setProfileSummary } from '../presentation/profile-summary';
import { setUnreadSummary } from '../presentation/unread-summary';
import { AuthProvider } from '../presentation/context';

const ID_A = '0a0a0a0a-0a0a-4a0a-8a0a-0a0a0a0a0a0a';
const ID_B = '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b';

const server = setupServer();
const assign = vi.fn();

const backend = (switchStatus = 200, avatarUrl: string | null = null) => {
  const switched: unknown[] = [];
  server.use(
    http.get('/api/auth/me/', () =>
      HttpResponse.json({
        code: 200,
        user: {
          id: ID_A,
          email: 'a@parka.test',
          displayName: 'Ada',
          avatarUrl,
        },
      }),
    ),
    http.get('/api/auth/accounts/', () =>
      HttpResponse.json({
        code: 200,
        activeId: ID_A,
        accounts: [
          { userId: ID_A, email: 'a@parka.test', avatarUrl: null },
          { userId: ID_B, email: 'b@parka.test', avatarUrl: null },
        ],
      }),
    ),
    http.post('/api/auth/switch/', async ({ request }) => {
      switched.push(await request.json());
      return HttpResponse.json(
        switchStatus === 200
          ? { code: 200, activeId: ID_B }
          : { code: 401, type: 'unauthorized', message: 'expired' },
      );
    }),
    http.post('/api/auth/logout/', () =>
      HttpResponse.json({ code: 200, location: '/sign-in/' }),
    ),
  );
  return switched;
};

const openMenu = async () => {
  render(
    <AuthProvider>
      <AccountMenu placement="side" />
      <AccountDrawer />
    </AuthProvider>,
  );
  await userEvent.click(
    await screen.findByRole('button', { name: /^Konto: a@parka.test/ }),
  );
};

describe('account drawer', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  beforeAll(() => {
    const real = window.location;
    // Live getters: the modal stack reads the URL through `window.location`.
    vi.stubGlobal('location', {
      get href() {
        return real.href;
      },
      get origin() {
        return real.origin;
      },
      get pathname() {
        return real.pathname;
      },
      get search() {
        return real.search;
      },
      get hash() {
        return real.hash;
      },
      assign,
      reload: vi.fn(),
    });
  });
  afterEach(() => {
    window.history.replaceState(null, '', '/app/');
    setProfileSummary({ name: null, avatarUrl: null });
    setUnreadSummary(0);
    registerNavigator(null);
    server.resetHandlers();
    assign.mockClear();
    window.sessionStorage.clear();
    window.localStorage.clear();
  });
  afterAll(() => {
    server.close();
    vi.unstubAllGlobals();
  });

  it('lists the signed-in accounts with the active one checked', async () => {
    backend();
    await openMenu();

    expect(
      await screen.findByRole('radio', { name: /a@parka.test/ }),
    ).toBeChecked();
    expect(
      screen.getByRole('radio', { name: /b@parka.test/ }),
    ).not.toBeChecked();
  });

  it('shows the freshly set profile picture on the active account row', async () => {
    backend();
    setProfileSummary({ avatarUrl: 'http://cdn/new.webp' });
    await openMenu();

    const row = await screen.findByRole('radio', { name: /a@parka.test/ });
    expect(within(row).getByRole('presentation')).toHaveAttribute(
      'src',
      'http://cdn/new.webp',
    );
  });

  it('falls back to the initial when an account picture fails to load', async () => {
    backend();
    server.use(
      http.get('/api/auth/accounts/', () =>
        HttpResponse.json({
          code: 200,
          activeId: ID_A,
          accounts: [
            { userId: ID_A, email: 'a@parka.test', avatarUrl: null },
            {
              userId: ID_B,
              email: 'b@parka.test',
              avatarUrl: 'http://cdn/gone.webp',
            },
          ],
        }),
      ),
    );
    await openMenu();

    const row = await screen.findByRole('radio', { name: /b@parka.test/ });
    fireEvent.error(within(row).getByRole('presentation'));

    expect(within(row).queryByRole('presentation')).toBeNull();
    expect(row).toHaveTextContent('B');
  });

  it('shows the unread count on the account button', async () => {
    backend();
    setUnreadSummary(3);
    render(
      <AuthProvider>
        <AccountMenu placement="bottom" />
      </AuthProvider>,
    );

    expect(
      await screen.findByRole('button', {
        name: 'Konto: a@parka.test, nieprzeczytane powiadomienia: 3',
      }),
    ).toBeVisible();
  });

  it('keeps the account button label plain without unread notifications', async () => {
    backend();
    render(
      <AuthProvider>
        <AccountMenu placement="bottom" />
      </AuthProvider>,
    );

    expect(
      await screen.findByRole('button', { name: 'Konto: a@parka.test' }),
    ).toBeVisible();
  });

  it('offers notifications with the unread count inside the open panel', async () => {
    backend();
    setUnreadSummary(12);
    await openMenu();

    const link = await screen.findByRole('link', { name: /Powiadomienia/ });
    expect(link).toHaveAttribute('href', APP_ROUTER.notifications());
    expect(link).toHaveTextContent('Nieprzeczytane: 9+');
  });

  it('takes the user to settings from the open panel', async () => {
    backend();
    const push = vi.fn();
    await openMenu();
    registerNavigator({ push, replace: vi.fn() });

    const link = await screen.findByRole('link', { name: 'Ustawienia' });
    expect(link).toHaveAttribute('href', APP_ROUTER.settings());
    await userEvent.click(link);

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(APP_ROUTER.settings()),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('launches the app tour from the open panel', async () => {
    backend();
    const opened = vi.fn();
    window.addEventListener(OPEN_TOUR_EVENT, opened);
    await openMenu();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Przewodnik po aplikacji' }),
    );

    await waitFor(() => expect(opened).toHaveBeenCalledOnce());
    expect(screen.queryByRole('dialog')).toBeNull();
    window.removeEventListener(OPEN_TOUR_EVENT, opened);
  });

  it('offers adding an account and signing out', async () => {
    backend();
    await openMenu();

    expect(
      await screen.findByRole('link', { name: 'Dodaj konto' }),
    ).toHaveAttribute('href', '/sign-in/');
    expect(
      screen.getByRole('button', { name: 'Wyloguj to konto' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Wyloguj ze wszystkich' }),
    ).toBeVisible();
  });

  it('opens a drawer with the user name, email and an edit button', async () => {
    backend();
    await openMenu();

    const drawer = await screen.findByRole('dialog', { name: 'Ada' });
    expect(drawer).toHaveTextContent('a@parka.test');
    expect(
      within(drawer).getByRole('button', { name: 'Edytuj profil' }),
    ).toBeVisible();
    expect(window.location.search).toBe('?modal=account');
  });

  it('shows the profile name once it is set', async () => {
    backend();
    setProfileSummary({ name: 'Ada Lovelace' });
    await openMenu();

    expect(
      await screen.findByRole('dialog', { name: 'Ada Lovelace' }),
    ).toBeVisible();
  });

  it('starts editing the profile on top of the drawer', async () => {
    backend();
    await openMenu();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Edytuj profil' }),
    );

    expect(window.location.search).toBe('?modal=account&modal=profile');
    expect(screen.getByRole('dialog', { name: 'Ada' })).toBeInTheDocument();
  });

  it('closes on Escape', async () => {
    backend();
    await openMenu();
    await screen.findByRole('dialog', { name: 'Ada' });

    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('closes on browser Back like a modal', async () => {
    backend();
    await openMenu();
    await screen.findByRole('dialog', { name: 'Ada' });

    window.history.back();

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(window.location.search).toBe('');
  });

  it('reopens from a deep link', async () => {
    backend();
    window.history.replaceState(null, '', '/app/?modal=account');
    render(
      <AuthProvider>
        <AccountDrawer />
      </AuthProvider>,
    );

    expect(await screen.findByRole('dialog', { name: 'Ada' })).toBeVisible();
  });

  it('shows the picture in the nav button once one is set', async () => {
    backend(200, 'http://cdn/me.webp');
    render(
      <AuthProvider>
        <AccountMenu placement="bottom" />
      </AuthProvider>,
    );

    const button = await screen.findByRole('button', {
      name: 'Konto: a@parka.test',
    });
    await waitFor(() =>
      expect(within(button).getByRole('presentation')).toHaveAttribute(
        'src',
        'http://cdn/me.webp',
      ),
    );
  });

  it('shows the default icon in the nav button without a picture', async () => {
    backend();
    render(
      <AuthProvider>
        <AccountMenu placement="bottom" />
      </AuthProvider>,
    );

    const button = await screen.findByRole('button', {
      name: 'Konto: a@parka.test',
    });
    expect(within(button).queryByRole('presentation')).toBeNull();
    expect(button).toHaveTextContent('Konto');
  });

  it('hides the bottom nav while the drawer is open', async () => {
    backend();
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
      await screen.findByRole('button', { name: /^Konto: a@parka.test/ }),
    );
    await screen.findByRole('dialog', { name: 'Ada' });

    await waitFor(() =>
      expect(
        screen.queryByRole('navigation', { name: 'Nawigacja dolna' }),
      ).toBeNull(),
    );
  });

  it('switches account and reloads onto the finance', async () => {
    const switched = backend();
    await openMenu();

    await userEvent.click(
      await screen.findByRole('radio', { name: /b@parka.test/ }),
    );

    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith(APP_ROUTER.finance()),
    );
    expect(switched).toEqual([{ userId: ID_B }]);
  });

  it('reports a failed switch and stays on the current account', async () => {
    backend(401);
    await openMenu();

    await userEvent.click(
      await screen.findByRole('radio', { name: /b@parka.test/ }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nie udało się przełączyć kontaACCOUNT_SWITCH_FAILED',
    );
    expect(assign).not.toHaveBeenCalled();
  });

  it('follows the server after signing out', async () => {
    backend();
    await openMenu();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Wyloguj to konto' }),
    );
    await userEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Wylogować to konto?' }),
      ).getByRole('button', { name: 'Wyloguj' }),
    );

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/sign-in/'));
  });

  it('drops the push subscription when signing out', async () => {
    const unsubscribe = vi.fn(async () => true);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistration: async () => ({
          pushManager: { getSubscription: async () => ({ unsubscribe }) },
        }),
      },
    });
    backend();
    await openMenu();
    unsubscribe.mockClear();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Wyloguj to konto' }),
    );
    await userEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Wylogować to konto?' }),
      ).getByRole('button', { name: 'Wyloguj' }),
    );

    await waitFor(() => expect(unsubscribe).toHaveBeenCalledTimes(1));
  });

  it('keeps the push subscription when signing out fails', async () => {
    const unsubscribe = vi.fn(async () => true);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistration: async () => ({
          pushManager: { getSubscription: async () => ({ unsubscribe }) },
        }),
      },
    });
    backend();
    server.use(
      http.post('/api/auth/logout/', () =>
        HttpResponse.json({ code: 500, type: 'internal', message: 'boom' }),
      ),
    );
    await openMenu();
    unsubscribe.mockClear();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Wyloguj to konto' }),
    );
    await userEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Wylogować to konto?' }),
      ).getByRole('button', { name: 'Wyloguj' }),
    );

    expect(
      await screen.findByText('Nie udało się wylogować'),
    ).toBeInTheDocument();
    expect(unsubscribe).not.toHaveBeenCalled();
  });

  it('asks before signing out and does nothing when cancelled', async () => {
    const logout = vi.fn();
    backend();
    server.use(
      http.post('/api/auth/logout/', () => {
        logout();
        return HttpResponse.json({ code: 200, location: '/sign-in/' });
      }),
    );
    await openMenu();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Wyloguj to konto' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Wylogować to konto?',
    });
    expect(dialog).toHaveTextContent('a@parka.test');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Anuluj' }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Wylogować to konto?' }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('dialog', { name: 'Ada' })).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });

  it('asks before signing out of every account', async () => {
    const bodies: unknown[] = [];
    backend();
    server.use(
      http.post('/api/auth/logout/', async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ code: 200, location: '/sign-in/' });
      }),
    );
    await openMenu();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Wyloguj ze wszystkich' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Wylogować ze wszystkich kont?',
    });
    expect(bodies).toEqual([]);
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Wyloguj' }),
    );

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/sign-in/'));
    expect(bodies).toEqual([{ all: true }]);
  });
});
