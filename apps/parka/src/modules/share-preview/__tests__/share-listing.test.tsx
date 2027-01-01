import { render, screen, waitFor, within } from '@testing-library/react';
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
} from 'vitest';
import { Main } from '../presentation/main';

const lesson = (id: string, title: string, reels: number) => ({
  id,
  title,
  description: '',
  reels: Array.from({ length: reels }, (_, at) => ({
    id: `${id}-r${at}`,
    body: `${title} ${at}`,
  })),
});

const SQL = [lesson('t-1', 'Joiny', 2), lesson('t-2', 'Agregaty', 1)];
let sql = SQL;
let git = [lesson('t-3', 'Gałęzie', 1)];
let done: string[] = [];

const server = setupServer(
  http.post('/api/share/open/', () =>
    HttpResponse.json({
      code: 200,
      data: {
        name: 'Kurs dla zespołu',
        expiresAt: null,
        remainingViews: null,
        catalogs: [
          { id: 'c-1', name: 'SQL', description: '', topics: sql },
          { id: 'c-2', name: 'Git', description: '', topics: git },
        ],
      },
    }),
  ),
  http.post('/api/share/progress/', () =>
    HttpResponse.json({ code: 200, data: { done, savedTo: 'device' } }),
  ),
  http.post('/api/share/rating/', () =>
    HttpResponse.json({ code: 200, data: { ratings: {} } }),
  ),
);

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() => {
  sql = SQL;
  git = [lesson('t-3', 'Gałęzie', 1)];
  done = [];
  window.localStorage.clear();
  window.history.replaceState(null, '', '/share/kurs/');
});

const row = (title: string) =>
  screen.getByRole('button', {
    name: new RegExp(`^Otwórz lekcję: ${title} `),
  });
const rows = () => screen.getAllByRole('button', { name: /^Otwórz lekcję/ });
const shown = () =>
  screen.findByRole('button', { name: /^Otwórz lekcję: Joiny/ });

describe('listing of a shared link', () => {
  it('numbers lessons and keeps the number when sorted by name', async () => {
    const user = userEvent.setup();
    render(<Main />);
    await shown();
    expect(row('Joiny')).toHaveAccessibleDescription('Numer 1');
    expect(row('Agregaty')).toHaveAccessibleDescription('Numer 2');

    await user.click(screen.getByRole('button', { name: 'Filtry' }));
    await user.click(screen.getByRole('radio', { name: 'Nazwa' }));
    await user.click(screen.getByRole('button', { name: /Pokaż lekcje/ }));
    // Closing the panel goes back in history: the choice must outlive it.
    await waitFor(() => expect(window.location.search).toContain('sort=title'));

    expect(rows()).toEqual([row('Agregaty'), row('Joiny')]);
    expect(row('Agregaty')).toHaveAccessibleDescription('Numer 2');
  });

  it('names a lesson after the text its row shows', async () => {
    sql = [{ ...lesson('t-1', 'Joiny', 2), description: 'Łączenie tabel' }];
    render(<Main />);

    expect(await shown()).toHaveAccessibleName(
      'Otwórz lekcję: Joiny Łączenie tabel 0/2 rolek',
    );
  });

  it('offers no owner filters and no editing', async () => {
    const user = userEvent.setup();
    render(<Main />);
    await shown();
    expect(screen.queryByRole('button', { name: /^Edytuj|^Usuń/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Dodaj/ })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Filtry' }));

    const panel = screen.getByRole('dialog', { name: 'Filtry i sortowanie' });
    expect(within(panel).queryByRole('group', { name: 'Tag' })).toBeNull();
    expect(
      within(panel).queryByRole('group', { name: 'Kategoria' }),
    ).toBeNull();
    expect(
      within(panel).queryByRole('radio', { name: 'Data dodania' }),
    ).toBeNull();
  });

  it('filters by progress and says so when nothing matches', async () => {
    done = ['t-2-r0'];
    const user = userEvent.setup();
    render(<Main />);
    await shown();

    await user.click(screen.getByRole('button', { name: 'Filtry' }));
    await user.click(screen.getByRole('radio', { name: 'Ukończone' }));
    await user.click(screen.getByRole('button', { name: 'Pokaż lekcje: 1' }));
    expect(rows()).toEqual([row('Agregaty')]);

    await user.click(
      screen.getByRole('button', { name: 'Filtry 1 (aktywne)' }),
    );
    await user.type(screen.getByRole('searchbox'), 'brak');
    await user.click(screen.getByRole('button', { name: 'Pokaż lekcje: 0' }));
    expect(
      screen.getByText('Brak wyników dla „brak”, Ukończone'),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: /Wyczyść/ }));
    expect(rows()).toHaveLength(2);
  });

  it('keeps the controls of the only catalog disabled, in the list and the filters', async () => {
    server.use(
      http.post('/api/share/open/', () =>
        HttpResponse.json({
          code: 200,
          data: {
            name: 'Kurs dla zespołu',
            expiresAt: null,
            remainingViews: null,
            catalogs: [
              { id: 'c-1', name: 'SQL', description: '', topics: sql },
            ],
          },
        }),
      ),
    );
    const user = userEvent.setup();
    render(<Main />);
    await shown();

    const expectDisabled = (name: string) => {
      const group = within(screen.getByRole('group', { name }));
      for (const label of [
        'Poprzedni katalog',
        'Wybierz katalog: SQL',
        'Następny katalog',
      ])
        expect(group.getByRole('button', { name: label })).toBeDisabled();
    };
    expectDisabled('Katalog');

    await user.click(screen.getByRole('button', { name: 'Filtry' }));

    expectDisabled('Katalog filtrów');
  });

  it('keeps the picker in the filters when there are two catalogs', async () => {
    const user = userEvent.setup();
    render(<Main />);
    await shown();

    await user.click(screen.getByRole('button', { name: 'Filtry' }));

    const field = within(
      screen.getByRole('group', { name: 'Katalog filtrów' }),
    );
    expect(
      field.getByRole('button', { name: 'Następny katalog' }),
    ).toBeEnabled();
    expect(
      field.getByRole('button', { name: /^Wybierz katalog: SQL/ }),
    ).toBeEnabled();
  });

  it('shows one catalog at a time with its statistics', async () => {
    const user = userEvent.setup();
    render(<Main />);
    await shown();
    expect(screen.getByText('Rolek na lekcję')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /^Otwórz lekcję: Gałęzie / }),
    ).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Następny katalog' }));

    expect(row('Gałęzie')).toBeVisible();
  });

  it('marks nothing on the first visit', async () => {
    render(<Main />);
    await shown();

    expect(screen.queryByText('Nowe')).toBeNull();
  });

  it('marks a lesson added since the last visit until it is opened', async () => {
    const first = render(<Main />);
    await shown();
    first.unmount();
    sql = [...SQL, lesson('t-4', 'Indeksy', 1)];

    const user = userEvent.setup();
    render(<Main />);
    await shown();

    expect(row('Indeksy')).toHaveAccessibleDescription('Numer 3, nowe');
    expect(row('Joiny')).toHaveAccessibleDescription('Numer 1');

    await user.click(row('Indeksy'));
    await user.click(screen.getByRole('button', { name: 'Zamknij' }));
    expect(row('Indeksy')).toHaveAccessibleDescription('Numer 3');
  });

  it('points at news waiting in another catalog', async () => {
    const first = render(<Main />);
    await shown();
    first.unmount();
    git = [...git, lesson('t-5', 'Rebase', 1)];

    render(<Main />);

    expect(
      await screen.findByRole('button', {
        name: 'Wybierz katalog: SQL, nowe w innych katalogach',
      }),
    ).toBeVisible();
  });
});
