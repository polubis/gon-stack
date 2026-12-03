import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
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
import { Main } from '../presentation/main';

const CREATED_AT = new Date().toISOString();

const expense = (merchant: string, amount: number) => ({
  merchant,
  amount,
  date: '2026-10-12T10:00:00.000Z',
  category: 'Spożywcze',
  paymentMethod: 'Karta',
  isBill: false,
});

const updated = (id = 'n-1', read = false) => ({
  id,
  kind: 'expense-updated',
  title: 'Zmieniono wydatek',
  body: 'Lidl',
  createdAt: CREATED_AT,
  read,
  payload: {
    before: expense('Biedronka', 45.2),
    after: expense('Lidl', 50),
  },
});

const created = (id = 'n-2', read = false) => ({
  id,
  kind: 'category-created',
  title: 'Dodano kategorię',
  body: 'Kawa',
  createdAt: CREATED_AT,
  read,
  payload: { category: { name: 'Kawa', icon: 'coffee', color: '#aabbcc' } },
});

const unfinished = (id = 'n-3') => ({
  id,
  kind: 'time-day-unfinished',
  title: 'Dzień się kończy, a zadania czekają',
  body: 'Niezrobione zadania: 3',
  createdAt: CREATED_AT,
  read: false,
  payload: {
    day: '2026-10-20',
    tasks: [
      { title: 'Siłownia', at: '18:00' },
      { title: 'Zakupy', at: null },
      { title: 'Bank', at: '16:30' },
    ],
    totalOpen: 5,
  },
});

type Item =
  | ReturnType<typeof updated>
  | ReturnType<typeof created>
  | ReturnType<typeof unfinished>;
type Page = {
  code: 200;
  data: Item[];
  nextCursor: string | null;
  unread: number;
};

const page = (data: Item[], patch: Partial<Page> = {}): Page => ({
  code: 200,
  data,
  nextCursor: null,
  unread: data.filter((n) => !n.read).length,
  ...patch,
});

type Reply = object | (() => object | Promise<object>);

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** Answers lists by cursor (`first` when none) and every PUT with `write`. */
const stubApi = ({
  pages,
  write = { code: 200, ok: true },
}: {
  pages: Record<string, Reply>;
  write?: object;
}) => {
  const calls: { method: string; url: string; body?: unknown }[] = [];
  server.use(
    http.all('/api/*', async ({ request }) => {
      const { pathname, searchParams, search } = new URL(request.url);
      const body =
        request.method === 'DELETE' ? await request.json() : undefined;
      calls.push({ method: request.method, url: pathname + search, body });
      if (request.method === 'PUT' || request.method === 'DELETE')
        return HttpResponse.json(write);
      const reply = pages[searchParams.get('cursor') ?? 'first']!;
      return HttpResponse.json(
        typeof reply === 'function' ? await reply() : reply,
      );
    }),
  );
  return calls;
};

/** Lets a test play the browser: report the sentinel as scrolled into view. */
const stubObserver = () => {
  const callbacks: IntersectionObserverCallback[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        callbacks.push(callback);
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  return () =>
    act(() => {
      callbacks.at(-1)?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
};

const rows = () => screen.getAllByRole('listitem');

describe('notifications screen', () => {
  beforeEach(() => stubObserver());
  afterEach(() => vi.unstubAllGlobals());

  it('lists notifications fetched from the backend', async () => {
    stubApi({ pages: { first: page([updated(), created()]) } });

    render(<Main />);

    expect(await screen.findByText('Zmieniono wydatek')).toBeTruthy();
    expect(screen.getByText('Dodano kategorię')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Powiadomienia' })).toBeTruthy();
  });

  it('shows the old value struck through and the new one highlighted', async () => {
    stubApi({ pages: { first: page([updated()]) } });

    render(<Main />);

    const diff = await screen.findByRole('group', { name: /Zmiany:/ });
    expect(
      within(diff)
        .getAllByRole('deletion')
        .map((el) => el.textContent)
        .join(' '),
    ).toContain('Biedronka');
    expect(
      within(diff)
        .getAllByRole('insertion')
        .map((el) => el.textContent)
        .join(' '),
    ).toContain('Lidl');
  });

  it('shows a created category as added values only', async () => {
    stubApi({ pages: { first: page([created()]) } });

    render(<Main />);

    const diff = await screen.findByRole('group', { name: /Zmiany:/ });
    expect(within(diff).queryByRole('deletion')).toBeNull();
    expect(within(diff).getByText(/Kawa/)).toBeTruthy();
  });

  it('summarises unfinished tasks and links to them, without a diff', async () => {
    stubApi({ pages: { first: page([unfinished()]) } });

    render(<Main />);

    expect(
      await screen.findByText(
        'Dziś: Siłownia, Zakupy, Bank · Niezrobione łącznie: 5',
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('group', { name: /Zmiany:/ })).toBeNull();
    expect(
      screen
        .getByRole('link', { name: 'Przejdź do zadań' })
        .getAttribute('href'),
    ).toBe('/app/time/?date=2026-10-20');
  });

  it('shows card placeholders while loading, not the empty state', async () => {
    const { promise, resolve: release } = Promise.withResolvers<Page>();
    stubApi({
      pages: {
        first: () => promise,
      },
    });

    render(<Main />);

    expect(screen.queryByText('Brak powiadomień')).toBeNull();
    expect(screen.queryByRole('list', { name: 'Powiadomienia' })).toBeNull();
    release(page([updated()]));
    expect(await screen.findByText('Zmieniono wydatek')).toBeTruthy();
  });

  it('explains an empty account with an icon, title and description', async () => {
    stubApi({ pages: { first: page([]) } });

    render(<Main />);

    expect(
      await screen.findByRole('heading', { name: 'Brak powiadomień' }),
    ).toBeTruthy();
    expect(screen.getByText(/pojawi się tu informacja o zmianie/)).toBeTruthy();
  });

  it('offers adding an expense as the way out of an empty account', async () => {
    stubApi({ pages: { first: page([]) } });

    render(<Main />);

    const action = await screen.findByRole('link', { name: 'Dodaj wydatek' });
    expect(action.getAttribute('href')).toContain('/app/expenses/new/');
  });

  it('shows an error with retry when loading fails', async () => {
    stubApi({
      pages: {
        first: { code: 500, type: 'internal-server', message: 'boom' },
      },
    });

    render(<Main />);

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByText('NOTIFICATIONS_LOAD')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeTruthy();
  });
});

describe('read state', () => {
  beforeEach(() => stubObserver());
  afterEach(() => vi.unstubAllGlobals());

  it('counts unread from the server total, not from loaded pages', async () => {
    stubApi({
      pages: { first: page([updated(), updated('n-3', true)], { unread: 30 }) },
    });

    render(<Main />);

    expect(await screen.findByText('30 nieprzeczytanych')).toBeTruthy();
  });

  it('keeps a notification visible, marked read, when it is marked as read', async () => {
    stubApi({
      pages: { first: page([updated(), created()], { unread: 12 }) },
    });
    const user = userEvent.setup();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    await user.click(
      screen.getAllByRole('button', { name: 'Oznacz jako przeczytane' })[0]!,
    );

    expect(await screen.findByText('11 nieprzeczytanych')).toBeTruthy();
    expect(rows()).toHaveLength(2);
    expect(screen.getByText('Przeczytane')).toBeTruthy();
    expect(
      screen.getAllByRole('button', { name: 'Oznacz jako przeczytane' }),
    ).toHaveLength(1);
  });

  it('keeps every notification visible when all are marked as read', async () => {
    const calls = stubApi({
      pages: { first: page([updated(), created()], { unread: 7 }) },
    });
    const user = userEvent.setup();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    await user.click(
      screen.getByRole('button', { name: 'Oznacz wszystkie jako przeczytane' }),
    );

    expect(await screen.findByText('Wszystko przeczytane')).toBeTruthy();
    expect(rows()).toHaveLength(2);
    expect(screen.getAllByText('Przeczytane')).toHaveLength(2);
    expect(
      (
        screen.getByRole('button', {
          name: 'Oznacz wszystkie jako przeczytane',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    await waitFor(() =>
      expect(calls.filter((c) => c.method === 'PUT').map((c) => c.url)).toEqual(
        ['/api/notifications/read-all/'],
      ),
    );
  });

  it('brings the unread marks back when marking all fails', async () => {
    stubApi({
      pages: { first: page([updated(), created()]) },
      write: { code: 500, type: 'internal-server', message: 'boom' },
    });
    const user = userEvent.setup();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    await user.click(
      screen.getByRole('button', { name: 'Oznacz wszystkie jako przeczytane' }),
    );

    expect(
      await screen.findByText('NOTIFICATION_MARK_ALL_READ_FAILED'),
    ).toBeTruthy();
    expect(screen.getByText('2 nieprzeczytanych')).toBeTruthy();
  });

  it('brings the unread mark back when saving fails', async () => {
    stubApi({
      pages: { first: page([updated()]) },
      write: { code: 500, type: 'internal-server', message: 'boom' },
    });
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Oznacz jako przeczytane' }),
    );

    expect(await screen.findByText('1 nieprzeczytane')).toBeTruthy();
    expect(screen.getByText('NOTIFICATION_MARK_READ_FAILED')).toBeTruthy();
    expect(rows()).toHaveLength(1);
  });
});

describe('infinite scroll', () => {
  afterEach(() => vi.unstubAllGlobals());

  const twoPages = () => ({
    first: page([updated('n-1'), updated('n-2')], {
      nextCursor: 'c1',
      unread: 4,
    }),
    c1: page([updated('n-3'), updated('n-4')], { unread: 4 }),
  });

  it('loads the next page when the end of the list scrolls into view', async () => {
    stubApi({ pages: twoPages() });
    const scrollToEnd = stubObserver();
    render(<Main />);
    await screen.findAllByText('Zmieniono wydatek');
    expect(rows()).toHaveLength(2);

    scrollToEnd();

    await waitFor(() => expect(rows()).toHaveLength(4));
    expect(screen.getByText('To wszystkie powiadomienia.')).toBeTruthy();
  });

  it('does not duplicate a notification that appears on two pages', async () => {
    stubApi({
      pages: {
        first: page([updated('n-1'), updated('n-2')], { nextCursor: 'c1' }),
        c1: page([updated('n-2'), updated('n-3')]),
      },
    });
    const scrollToEnd = stubObserver();
    render(<Main />);
    await screen.findAllByText('Zmieniono wydatek');

    scrollToEnd();

    await waitFor(() => expect(rows()).toHaveLength(3));
  });

  it('offers a load more button when scrolling cannot be observed', async () => {
    stubApi({ pages: twoPages() });
    vi.stubGlobal('IntersectionObserver', undefined);
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Wczytaj więcej' }),
    );

    await waitFor(() => expect(rows()).toHaveLength(4));
  });

  it('shows card placeholders while the next page loads', async () => {
    const { promise, resolve: release } = Promise.withResolvers<Page>();
    stubApi({
      pages: {
        first: page([updated('n-1')], { nextCursor: 'c1' }),
        c1: () => promise,
      },
    });
    const scrollToEnd = stubObserver();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    scrollToEnd();

    expect(
      await screen.findByText('Wczytuję kolejne powiadomienia'),
    ).toBeTruthy();
    expect(rows()).toHaveLength(1);
    release(page([updated('n-2')]));
    await waitFor(() => expect(rows()).toHaveLength(2));
  });

  const failNextPageOnce = () => {
    let calls = 0;
    stubApi({
      pages: {
        first: page([updated('n-1')], { nextCursor: 'c1' }),
        c1: () =>
          ++calls === 1
            ? { code: 500, type: 'internal-server', message: 'boom' }
            : page([updated('n-2')]),
      },
    });
  };

  it('offers a retry when the next page fails', async () => {
    failNextPageOnce();
    const scrollToEnd = stubObserver();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    scrollToEnd();

    await screen.findByText('NOTIFICATIONS_LOAD_MORE');
    expect(rows()).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeTruthy();
  });

  it('continues with the next page after the retry', async () => {
    failNextPageOnce();
    const scrollToEnd = stubObserver();
    const user = userEvent.setup();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');
    scrollToEnd();
    await screen.findByText('NOTIFICATIONS_LOAD_MORE');

    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(screen.getByText('To wszystkie powiadomienia.')).toBeTruthy();
  });

  describe('deleting', () => {
    beforeEach(() => window.history.replaceState(null, '', '/'));

    const three = () =>
      page([updated('n-1'), updated('n-2'), created('n-3', true)]);

    const startSelecting = async (user: ReturnType<typeof userEvent.setup>) => {
      await screen.findAllByText('Zmieniono wydatek');
      await user.click(screen.getByRole('button', { name: 'Zaznacz' }));
    };

    it('says old notifications are removed after 30 days', async () => {
      stubApi({ pages: { first: three() } });

      render(<Main />);

      expect(
        await screen.findByText(
          'Powiadomienia starsze niż 30 dni są usuwane automatycznie.',
        ),
      ).toBeTruthy();
    });

    it('deletes only the selected notifications after confirmation', async () => {
      const calls = stubApi({ pages: { first: three() } });
      const user = userEvent.setup();
      render(<Main />);
      await startSelecting(user);

      await user.click(
        screen.getAllByRole('checkbox', {
          name: /Zaznacz: Zmieniono wydatek/,
        })[0]!,
      );
      await user.click(screen.getByRole('button', { name: 'Akcje' }));
      await user.click(
        screen.getByRole('menuitem', { name: 'Usuń zaznaczone (1)' }),
      );
      await user.click(await screen.findByRole('button', { name: 'Usuń' }));

      await waitFor(() => expect(rows()).toHaveLength(2));
      expect(calls.find((c) => c.method === 'DELETE')?.body).toEqual({
        ids: ['n-1'],
      });
      expect(screen.getByRole('button', { name: 'Zaznacz' })).toBeTruthy();
    });

    it('keeps everything when the confirmation is cancelled', async () => {
      const calls = stubApi({ pages: { first: three() } });
      const user = userEvent.setup();
      render(<Main />);
      await startSelecting(user);
      await user.click(
        screen.getByRole('button', { name: 'Zaznacz wszystkie' }),
      );
      await user.click(screen.getByRole('button', { name: 'Akcje' }));
      await user.click(
        screen.getByRole('menuitem', { name: 'Usuń zaznaczone (3)' }),
      );

      await user.click(await screen.findByRole('button', { name: 'Anuluj' }));

      await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Usuń' })).toBeNull(),
      );
      expect(rows()).toHaveLength(3);
      expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    });

    it('cannot delete while nothing is selected', async () => {
      stubApi({ pages: { first: three() } });
      const user = userEvent.setup();
      render(<Main />);
      await startSelecting(user);

      await user.click(screen.getByRole('button', { name: 'Akcje' }));

      expect(
        (
          screen.getByRole('menuitem', {
            name: 'Usuń zaznaczone (0)',
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(true);
    });

    it('leaves select mode without deleting', async () => {
      stubApi({ pages: { first: three() } });
      const user = userEvent.setup();
      render(<Main />);
      await startSelecting(user);

      await user.click(screen.getByRole('button', { name: 'Anuluj' }));

      expect(screen.queryByRole('checkbox')).toBeNull();
      expect(screen.getByRole('button', { name: 'Zaznacz' })).toBeTruthy();
    });

    it('brings the notifications back when deleting fails', async () => {
      stubApi({
        pages: { first: three() },
        write: { code: 500, type: 'internal-server', message: 'boom' },
      });
      const user = userEvent.setup();
      render(<Main />);
      await startSelecting(user);
      await user.click(
        screen.getByRole('button', { name: 'Zaznacz wszystkie' }),
      );
      await user.click(screen.getByRole('button', { name: 'Akcje' }));
      await user.click(
        screen.getByRole('menuitem', { name: 'Usuń zaznaczone (3)' }),
      );
      await user.click(await screen.findByRole('button', { name: 'Usuń' }));

      await screen.findByText('NOTIFICATION_DELETE_FAILED');
      expect(rows()).toHaveLength(3);
    });
  });
});

describe('marking selected as read', () => {
  beforeEach(() => window.history.replaceState(null, '', '/'));

  const selectFirst = async (user: ReturnType<typeof userEvent.setup>) => {
    await screen.findAllByText('Zmieniono wydatek');
    await user.click(screen.getByRole('button', { name: 'Zaznacz' }));
    await user.click(
      screen.getAllByRole('checkbox', {
        name: /Zaznacz: Zmieniono wydatek/,
      })[0]!,
    );
    await user.click(screen.getByRole('button', { name: 'Akcje' }));
  };

  it('marks only the selected notifications as read and leaves select mode', async () => {
    const calls = stubApi({
      pages: { first: page([updated('n-1'), updated('n-2')], { unread: 2 }) },
    });
    const user = userEvent.setup();
    render(<Main />);
    await selectFirst(user);

    await user.click(
      screen.getByRole('menuitem', {
        name: 'Oznacz zaznaczone jako przeczytane (1)',
      }),
    );

    expect(await screen.findByText('1 nieprzeczytane')).toBeTruthy();
    expect(rows()).toHaveLength(2);
    expect(screen.getAllByText('Przeczytane')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Zaznacz' })).toBeTruthy();
    await waitFor(() =>
      expect(calls.filter((c) => c.method === 'PUT').map((c) => c.url)).toEqual(
        ['/api/notifications/n-1/'],
      ),
    );
  });

  it('cannot mark as read while nothing is selected', async () => {
    stubApi({ pages: { first: page([updated('n-1')]) } });
    const user = userEvent.setup();
    render(<Main />);
    await screen.findAllByText('Zmieniono wydatek');
    await user.click(screen.getByRole('button', { name: 'Zaznacz' }));

    await user.click(screen.getByRole('button', { name: 'Akcje' }));

    expect(
      (
        screen.getByRole('menuitem', {
          name: 'Oznacz zaznaczone jako przeczytane (0)',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it('brings the unread marks back when saving fails', async () => {
    stubApi({
      pages: { first: page([updated('n-1')]) },
      write: { code: 500, type: 'internal-server', message: 'boom' },
    });
    const user = userEvent.setup();
    render(<Main />);
    await selectFirst(user);

    await user.click(
      screen.getByRole('menuitem', {
        name: 'Oznacz zaznaczone jako przeczytane (1)',
      }),
    );

    await screen.findByText('NOTIFICATION_MARK_READ_FAILED');
    expect(screen.getByText('1 nieprzeczytane')).toBeTruthy();
  });
});

describe('selecting', () => {
  beforeEach(() => {
    stubObserver();
    window.history.replaceState(null, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  const three = () =>
    page([updated('n-1'), updated('n-2'), created('n-3', true)]);

  const startSelecting = async (user: ReturnType<typeof userEvent.setup>) => {
    await screen.findAllByText('Zmieniono wydatek');
    await user.click(screen.getByRole('button', { name: 'Zaznacz' }));
  };

  it('counts how many notifications are selected', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);

    await user.click(
      screen.getAllByRole('checkbox', {
        name: /Zaznacz: Zmieniono wydatek/,
      })[0]!,
    );

    expect(screen.getByText('Zaznaczono: 1')).toBeTruthy();
  });

  it('unticks a notification when its checkbox is clicked again', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);
    const [first] = screen.getAllByRole('checkbox', {
      name: /Zaznacz: Zmieniono wydatek/,
    });

    await user.click(first!);
    await user.click(first!);

    expect((first as HTMLInputElement).checked).toBe(false);
    expect(screen.getByText('Zaznaczono: 0')).toBeTruthy();
  });

  it('selects with the keyboard', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);
    const [first] = screen.getAllByRole('checkbox', {
      name: /Zaznacz: Zmieniono wydatek/,
    });

    first!.focus();
    await user.keyboard(' ');

    expect((first as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText('Zaznaczono: 1')).toBeTruthy();
  });

  it('selects everything, then clears the selection with the same button', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);

    await user.click(screen.getByRole('button', { name: 'Zaznacz wszystkie' }));

    expect(screen.getByText('Zaznaczono: 3')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Odznacz wszystkie' }));

    expect(screen.getByText('Zaznaczono: 0')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Zaznacz wszystkie' }),
    ).toBeTruthy();
  });

  it('starts a fresh selection after leaving select mode', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);
    await user.click(screen.getByRole('button', { name: 'Zaznacz wszystkie' }));
    await user.click(screen.getByRole('button', { name: 'Anuluj' }));

    await user.click(screen.getByRole('button', { name: 'Zaznacz' }));

    expect(screen.getByText('Zaznaczono: 0')).toBeTruthy();
  });

  it('cannot start selecting in an empty account', async () => {
    stubApi({ pages: { first: page([]) } });
    render(<Main />);

    const button = await screen.findByRole('button', { name: 'Zaznacz' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });

  it('cannot mark all as read when everything is read', async () => {
    stubApi({ pages: { first: page([created('n-3', true)]) } });
    render(<Main />);
    await screen.findByText('Dodano kategorię');

    const button = screen.getByRole('button', {
      name: 'Oznacz wszystkie jako przeczytane',
    });

    expect((button as HTMLButtonElement).disabled).toBe(true);
  });
});
