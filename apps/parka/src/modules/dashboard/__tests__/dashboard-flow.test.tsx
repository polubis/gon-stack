import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { dayLabel } from '@/shared/date/date';
import { addDays, todayDay } from '@/shared/period/period';
import { Main } from '../presentation/main';

const TODAY = todayDay();

const FAILURE = { code: 500, type: 'internal-server-error', message: 'boom' };

const FINANCE = {
  total: 1250,
  change: 12,
  previousTotal: 1100,
  userName: 'Ala Nowak',
  transactions: 9,
  dailyAverage: 41.5,
  series: [],
  previousSeries: [],
  monthlyLimit: 2000,
  categories: [
    {
      categoryId: 'c-1',
      name: 'Jedzenie',
      color: '#22c55e',
      amount: 800,
      pct: 64,
    },
    {
      categoryId: 'c-2',
      name: 'Transport',
      color: '#3b82f6',
      amount: 450,
      pct: 36,
    },
  ],
};

const EMPTY_FINANCE = {
  ...FINANCE,
  total: 0,
  change: 0,
  transactions: 0,
  dailyAverage: 0,
  categories: [],
};

const task = (id: string, day: string, done: boolean, at: string | null) => ({
  id,
  key: null,
  title: `Zadanie ${id}`,
  description: null,
  categoryId: 'tc-1',
  priorityId: 'p-1',
  day,
  at,
  done,
  inProgress: false,
  statusId: null,
  device: null,
  recurringId: null,
  recurringInterval: null,
  occurrenceDate: null,
});

const TIME = {
  categories: [
    { id: 'tc-1', name: 'Praca', icon: 'briefcase', color: '#f97316' },
  ],
  priorities: [],
  statuses: [],
  tasks: [
    task('a', TODAY, true, '08:00'),
    task('b', TODAY, false, '10:30'),
    task('c', addDays(TODAY, -2), false, null),
    task('d', addDays(TODAY, 1), false, null),
  ],
  backlog: [],
};

const EMPTY_TIME = { ...TIME, tasks: [], backlog: [] };

const topic = (id: string, reelCount: number, doneCount: number) => ({
  id,
  catalogId: 'cat-1',
  title: `Temat ${id}`,
  description: '',
  position: 0,
  studyDay: addDays(TODAY, 1),
  tagIds: [],
  reelCount,
  doneCount,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
});

const KNOWLEDGE = {
  categories: [],
  catalogs: [],
  tags: [],
  topics: [topic('react', 10, 4), topic('sql', 5, 5)],
  summary: {
    topics: 2,
    startedTopics: 1,
    doneTopics: 1,
    reels: 15,
    doneReels: 9,
  },
};

const EMPTY_KNOWLEDGE = {
  ...KNOWLEDGE,
  topics: [],
  summary: {
    topics: 0,
    startedTopics: 0,
    doneTopics: 0,
    reels: 0,
    doneReels: 0,
  },
};

const NOTIFICATIONS = {
  data: [
    {
      id: 'n-1',
      title: 'Limit przekroczony',
      body: 'Wydano 105% limitu.',
      createdAt: new Date().toISOString(),
      read: false,
      kind: 'other',
      payload: null,
    },
  ],
  nextCursor: null,
  unread: 1,
};

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

type Stub = { failing?: boolean; data: unknown };

const ok = ({ failing, data }: Stub, wrap = true) =>
  HttpResponse.json(
    failing
      ? FAILURE
      : wrap
        ? { code: 200, data }
        : { code: 200, ...(data as object) },
  );

const stubApi = ({
  finance = { data: FINANCE },
  time = { data: TIME },
  knowledge = { data: KNOWLEDGE },
  notifications = { data: NOTIFICATIONS },
}: Partial<
  Record<'finance' | 'time' | 'knowledge' | 'notifications', Stub>
> = {}) =>
  server.use(
    http.get('/api/finance/', () => ok(finance)),
    http.get('/api/time/', () => ok(time)),
    http.get('/api/knowledge/', () => ok(knowledge)),
    http.get('/api/notifications/', () => ok(notifications, false)),
  );

const section = (name: string) => screen.getByRole('region', { name });

describe('dashboard', () => {
  it('folds a long list of today tasks behind a button that opens them all', async () => {
    const user = userEvent.setup();
    stubApi({
      time: {
        data: {
          ...TIME,
          tasks: Array.from({ length: 7 }, (_, i) =>
            task(`long-${i}`, TODAY, false, null),
          ),
        },
      },
    });

    render(<Main />);

    await user.click(
      await within(section('Czas')).findByRole('button', {
        name: 'Pokaż wszystkie',
      }),
    );

    const popup = within(await screen.findByRole('dialog'));
    expect(popup.getAllByText(/^Zadanie long-\d$/)).toHaveLength(7);
  });

  it('marks only the days of the week with every task done', async () => {
    stubApi({
      time: {
        data: {
          ...TIME,
          tasks: [
            task('a', TODAY, true, null),
            task('b', TODAY, false, null),
            task('c', addDays(TODAY, 1), true, null),
            task('d', addDays(TODAY, 1), true, null),
          ],
        },
      },
    });

    render(<Main />);

    const week = await within(section('Czas')).findByRole('list', {
      name: 'Zadania w najbliższym tygodniu',
    });
    const [today, tomorrow, free] = within(week).getAllByRole('listitem');
    const mark = { name: 'Wszystkie zadania zrobione' };
    expect(today).toHaveTextContent('zrobione 1 z 2');
    expect(within(today).queryByRole('img', mark)).toBeNull();
    expect(tomorrow).toHaveTextContent('zrobione 2 z 2');
    expect(within(tomorrow).getByRole('img', mark)).toBeTruthy();
    expect(within(free).queryByRole('img', mark)).toBeNull();
  });

  it('titles itself a summary and sums up every module', async () => {
    stubApi();

    render(<Main />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Podsumowanie' }),
    ).toBeTruthy();
    const finance = section('Finanse');
    await waitFor(() =>
      expect(within(finance).getByText(/1250,00/)).toBeTruthy(),
    );
    expect(screen.queryByText(/Dzień dobry|Dobry wieczór|, Ala/)).toBeNull();
    expect(
      within(finance).getByRole('progressbar', {
        name: /Wykorzystano 63% limitu/,
      }),
    ).toBeTruthy();
    expect(within(finance).getByText('Jedzenie')).toBeTruthy();

    const time = section('Czas');
    await waitFor(() =>
      expect(
        within(time).getByRole('progressbar', {
          name: 'Zrobiono 1 z 2 zadań na dziś',
        }),
      ).toBeTruthy(),
    );
    expect(within(time).getByText('Zadanie b')).toBeTruthy();
    expect(within(time).getByText('zaległe').parentElement).toHaveTextContent(
      '1',
    );

    const knowledge = section('Wiedza');
    await waitFor(() =>
      expect(within(knowledge).getByText('Temat react')).toBeTruthy(),
    );
    expect(within(knowledge).queryByText('Temat sql')).toBeNull();

    const notifications = section('Powiadomienia');
    await waitFor(() =>
      expect(
        within(notifications).getByText('Limit przekroczony'),
      ).toBeTruthy(),
    );
    expect(within(notifications).getByText('Nieprzeczytane: 1')).toBeTruthy();
  });

  it('opens a listed task and a listed topic straight from the dashboard', async () => {
    stubApi();

    render(<Main />);

    const task = await within(section('Czas')).findByRole('link', {
      name: 'Szczegóły zadania: Zadanie b 10:30',
    });
    expect(task).toHaveAttribute('href', '/app/time/?modal=task-view:b');
    const topic = await within(section('Wiedza')).findByRole('link', {
      name: `Rolki lekcji: Temat react ${dayLabel(addDays(TODAY, 1), 'short', false)}`,
    });
    expect(topic).toHaveAttribute(
      'href',
      '/app/knowledge/?modal=topic-reels:react',
    );
  });

  it('links every widget to its module', async () => {
    stubApi();

    render(<Main />);

    expect(
      screen.getByRole('link', { name: 'Otwórz finanse' }),
    ).toHaveAttribute('href', '/app/');
    expect(screen.getByRole('link', { name: 'Otwórz czas' })).toHaveAttribute(
      'href',
      '/app/time/',
    );
    expect(screen.getByRole('link', { name: 'Otwórz wiedzę' })).toHaveAttribute(
      'href',
      '/app/knowledge/',
    );
    expect(
      screen.getByRole('link', { name: 'Otwórz powiadomienia' }),
    ).toHaveAttribute('href', '/app/notifications/');
  });

  it('invites to start when every module is still empty', async () => {
    stubApi({
      finance: { data: EMPTY_FINANCE },
      time: { data: EMPTY_TIME },
      knowledge: { data: EMPTY_KNOWLEDGE },
      notifications: { data: { ...NOTIFICATIONS, data: [], unread: 0 } },
    });

    render(<Main />);

    expect(
      await screen.findByText('Brak wydatków w tym miesiącu'),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Dodaj wydatek' })).toBeTruthy();
    expect(
      await screen.findByText('Brak zadań na najbliższe dni'),
    ).toBeTruthy();
    expect(
      await screen.findByText('Biblioteka wiedzy jest pusta'),
    ).toBeTruthy();
    expect(await screen.findByText('Brak powiadomień')).toBeTruthy();
  });

  it('opens the add form of the module from every empty widget', async () => {
    stubApi({
      finance: { data: EMPTY_FINANCE },
      time: { data: EMPTY_TIME },
      knowledge: { data: EMPTY_KNOWLEDGE },
    });

    render(<Main />);

    expect(
      await screen.findByRole('link', { name: 'Dodaj wydatek' }),
    ).toHaveAttribute('href', '/app/expenses/new/');
    expect(
      await screen.findByRole('link', { name: /Zaplanuj dzień/ }),
    ).toHaveAttribute('href', '/app/time/?modal=task-new');
    expect(
      await screen.findByRole('link', { name: /Dodaj lekcję/ }),
    ).toHaveAttribute('href', '/app/knowledge/?modal=topic-new');
  });

  it('keeps other widgets working when one fails, and retries it', async () => {
    stubApi({ time: { failing: true, data: null } });

    render(<Main />);

    const time = section('Czas');
    expect(await within(time).findByText('DASHBOARD_TIME_LOAD')).toBeTruthy();
    expect(within(time).getByText('boom')).toBeTruthy();
    await waitFor(() =>
      expect(within(section('Finanse')).getByText(/1250,00/)).toBeTruthy(),
    );

    stubApi();
    await userEvent.click(
      within(time).getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(await within(time).findByText('Zadanie b')).toBeTruthy();
    expect(within(time).queryByText('DASHBOARD_TIME_LOAD')).toBeNull();
  });

  it('explains in Polish a failure the server gave no reason for', async () => {
    stubApi();
    server.use(
      http.get('/api/finance/', () => HttpResponse.json({ code: 500 })),
    );

    render(<Main />);

    const finance = section('Finanse');
    expect(
      await within(finance).findByText('Serwer nie podał przyczyny błędu.'),
    ).toBeTruthy();
  });
});
