import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { task, setupTimeBackend } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const row = (title: string) =>
  screen.findByRole('button', { name: `Szczegóły zadania: ${title}` });

const queryParams = (url: string) => new URL(url).searchParams;

describe('time loading', () => {
  it('shows tasks of the day in time order with the current hour marked', async () => {
    backend.seed([
      task({ id: 't-2', title: 'Obiad', at: '13:00', priorityId: 'medium' }),
      task({ id: 't-1', title: 'Raport', at: '09:00' }),
      task({ id: 't-3', title: 'Rachunek', at: null }),
      task({ id: 't-4', title: 'Inny dzień', day: '2026-10-21' }),
    ]);
    renderTime();

    await row('Raport');

    const plan = within(
      screen.getByRole('region', { name: 'Zadania na dziś' }),
    );
    expect(
      plan
        .getAllByRole('button', { name: /^Szczegóły zadania:/ })
        .map((b) => b.textContent),
    ).toEqual(['Raport', 'Obiad', 'Rachunek']);
    expect(screen.getByRole('listitem', { current: 'time' })).toHaveTextContent(
      'Obiad',
    );
    expect(screen.queryByText('Inny dzień')).toBeNull();
  });

  it('groups regular and recurring tasks of the day per category', async () => {
    backend.seed([
      task({ id: 't-1', title: 'Raport', categoryId: 'work' }),
      task({ id: 't-2', title: 'Pranie', categoryId: 'home', at: '10:00' }),
      task({ id: 't-3', title: 'Spotkanie', categoryId: 'work', at: '11:00' }),
      task({
        id: 't-4',
        title: 'Ćwiczenia',
        categoryId: 'health',
        recurringId: 'r-1',
        occurrenceDate: TODAY,
      }),
    ]);
    renderTime();
    await row('Raport');

    const plan = within(
      screen.getByRole('region', { name: 'Zadania na dziś' }),
    );
    expect(
      plan
        .getAllByRole('region')
        .map((group) => group.getAttribute('aria-label')),
    ).toEqual(['Praca', 'Dom', 'Zdrowie']);
    expect(
      within(plan.getByRole('region', { name: 'Praca' }))
        .getAllByRole('button', { name: /^Szczegóły zadania:/ })
        .map((b) => b.textContent),
    ).toEqual(['Raport', 'Spotkanie']);
    expect(
      within(plan.getByRole('region', { name: 'Zdrowie' })).getByText(
        'Ćwiczenia',
      ),
    ).toBeVisible();
  });

  it('names the period in the empty state', async () => {
    renderTime();

    expect(
      await screen.findByText(
        'Nic nie zaplanowano: wtorek, 20 października 2026.',
      ),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Dodaj zadanie' })).toBeVisible();
  });

  it('shows no loading bar on the first load', async () => {
    const answer = backend.holdReads();
    renderTime();
    await waitFor(() => expect(backend.reads()).toHaveLength(1));

    expect(screen.queryByText('Ładowanie danych')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Brak zadań' })).toBeNull();
    answer();
    expect(
      await screen.findByRole('heading', { name: 'Brak zadań' }),
    ).toBeVisible();
  });

  it('shows the loading bar while reading past the year', async () => {
    const user = userEvent.setup();
    renderTime('day', '2026-12-31');
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const answer = backend.holdReads();

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));

    expect(await screen.findByText('Ładowanie danych')).toBeInTheDocument();
    answer();
    await waitFor(() =>
      expect(screen.queryByText('Ładowanie danych')).toBeNull(),
    );
  });

  // Each start date makes the next period the first one past the year.
  it.each([
    ['day', '2026-12-31'],
    ['week', '2026-12-27'],
    ['month', '2026-12-31'],
    ['year', '2026-12-31'],
  ] as const)(
    'holds a placeholder while an empty %s past the year loads',
    async (kind, start) => {
      const user = userEvent.setup();
      // Placeholders are hidden from assistive tech: count their rows.
      const rows = () =>
        screen.queryAllByRole('listitem', { hidden: true }).length;
      renderTime(kind, start);
      await screen.findByRole('heading', { name: 'Brak zadań' });
      const emptyRows = rows();
      const answer = backend.holdReads();

      await user.click(screen.getByRole('button', { name: 'Następny okres' }));
      await screen.findByText('Ładowanie danych');

      expect(screen.queryByRole('heading', { name: 'Brak zadań' })).toBeNull();
      expect(rows()).toBeGreaterThan(emptyRows);
      answer();
      expect(
        await screen.findByRole('heading', { name: 'Brak zadań' }),
      ).toBeVisible();
      expect(rows()).toBe(emptyRows);
    },
  );

  it('explains why loading failed', async () => {
    backend.state.failReads = true;

    renderTime();

    expect(
      await screen.findByText('Nie udało się wczytać zadań'),
    ).toBeVisible();
    expect(screen.getByText('TIME_LOAD')).toBeVisible();
    expect(screen.getByText('Database unavailable')).toBeVisible();
  });

  it('shows the error card when the failure has no message', async () => {
    backend.state.failReads = true;
    backend.state.readFailure = { code: 500 };

    renderTime();

    expect(
      await screen.findByText('Serwer nie podał przyczyny błędu.'),
    ).toBeVisible();
    expect(screen.getByText('Nie udało się wczytać zadań')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
  });

  it('loads the tasks after the retry', async () => {
    const user = userEvent.setup();
    backend.state.failReads = true;
    renderTime();
    await screen.findByText('Nie udało się wczytać zadań');
    backend.state.failReads = false;
    backend.seed([task()]);

    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(await row('Raport miesięczny')).toBeVisible();
  });
});

describe('time navigation', () => {
  it('loads the next day and keeps the date in the address', async () => {
    const user = userEvent.setup();
    backend.seed([
      task(),
      task({ id: 't-2', title: 'Jutro', day: '2026-10-21' }),
    ]);
    renderTime();
    await row('Raport miesięczny');

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));

    expect(await row('Jutro')).toBeVisible();
    expect(
      screen.getByRole('group', { name: 'Zakres czasu' }),
    ).toHaveTextContent('śr. 21 paź 2026');
    expect(window.location.search).toContain('date=2026-10-21');
    expect(backend.reads()).toHaveLength(1);
  });

  it('returns to today with the Dziś option', async () => {
    const user = userEvent.setup();
    renderTime('day', '2026-11-05');
    await screen.findByRole('heading', { name: 'Brak zadań' });

    await user.click(screen.getByRole('button', { name: /Zakres:/ }));
    await user.click(await screen.findByRole('button', { name: 'Dziś' }));

    expect(
      await screen.findByText(
        'Nic nie zaplanowano: wtorek, 20 października 2026.',
      ),
    ).toBeVisible();
    expect(window.location.search).toContain('date=2026-10-20');
  });

  it('returns to the current week with the Dziś option in the week view', async () => {
    const user = userEvent.setup();
    renderTime('week', '2026-11-05');
    await screen.findByRole('heading', { name: 'Brak zadań' });

    await user.click(screen.getByRole('button', { name: /Zakres:/ }));
    await user.click(await screen.findByRole('button', { name: 'Dziś' }));

    expect(
      await screen.findByRole('group', { name: 'Zakres czasu' }),
    ).toHaveTextContent('pon. 19 – niedz. 25 paź 2026');
    expect(window.location.search).toContain('date=2026-10-20');
    expect(backend.reads()).toHaveLength(1);
  });

  const openRangeList = async (user: ReturnType<typeof userEvent.setup>) => {
    renderTime('day', '2026-11-05');
    await screen.findByRole('heading', { name: 'Brak zadań' });
    await user.click(screen.getByRole('button', { name: /Zakres:/ }));
    await screen.findByRole('list', { name: 'Zakres' });
  };

  it('reaches Dziś with the keyboard', async () => {
    const user = userEvent.setup();
    await openRangeList(user);

    await user.keyboard('{End}');

    expect(screen.getByRole('button', { name: 'Dziś' })).toHaveFocus();
  });

  it('returns to today with Dziś', async () => {
    const user = userEvent.setup();
    await openRangeList(user);
    await user.keyboard('{End}');

    await user.keyboard('{Enter}');

    expect(
      await screen.findByText(
        'Nic nie zaplanowano: wtorek, 20 października 2026.',
      ),
    ).toBeVisible();
  });

  it('closes the range list after Dziś', async () => {
    const user = userEvent.setup();
    renderTime('day', '2026-11-05');
    await screen.findByRole('heading', { name: 'Brak zadań' });

    await user.click(screen.getByRole('button', { name: /Zakres:/ }));
    await user.click(await screen.findByRole('button', { name: 'Dziś' }));

    await waitFor(() =>
      expect(screen.queryByRole('list', { name: 'Zakres' })).toBeNull(),
    );
  });

  it('asks for every task at once, whatever the view', async () => {
    renderTime('week');
    await screen.findByRole('heading', { name: 'Brak zadań' });

    const first = backend.reads()[0]!;
    expect(queryParams(first.url).get('from')).toBeNull();
    expect(queryParams(first.url).get('to')).toBe('2026-12-31');
    expect(
      screen.getByRole('group', { name: 'Zakres czasu' }),
    ).toHaveTextContent('pon. 19 – niedz. 25 paź 2026');
  });
});
