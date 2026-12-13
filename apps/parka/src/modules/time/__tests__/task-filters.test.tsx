import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const seedTasks = () =>
  backend.seed([
    task({ id: 't-1', title: 'Zrobione', at: '09:00', done: true }),
    task({ id: 't-2', title: 'Otwarte', at: '10:00', priorityId: 'low' }),
    task({
      id: 't-3',
      title: 'Alfa domowe',
      at: null,
      categoryId: 'home',
      priorityId: 'high',
    }),
  ]);

const detailsOf = (title: string) => ({
  name: `Szczegóły zadania: ${title}`,
  hidden: true,
});

const openPanel = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: /^Filtry/ }));
  return within(
    await screen.findByRole('dialog', { name: 'Filtry i sortowanie' }),
  );
};

const params = () => new URLSearchParams(window.location.search);

describe('task filters', () => {
  it('opens the panel from the header and keeps it in the URL', async () => {
    const user = userEvent.setup();
    seedTasks();
    renderTime();

    await openPanel(user);

    expect(params().getAll('modal')).toEqual(['filters']);
  });

  it('hides done tasks once the status "Do zrobienia" is picked', async () => {
    const user = userEvent.setup();
    seedTasks();
    renderTime();
    const panel = await openPanel(user);

    await user.click(panel.getByRole('button', { name: 'Do zrobienia' }));

    expect(
      screen.queryByRole('button', detailsOf('Zrobione')),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', detailsOf('Otwarte'))).toBeVisible();
    expect(params().get('status')).toBe('open');
    expect(
      screen.getByRole('button', { name: 'Filtry, aktywne: 1', hidden: true }),
    ).toBeInTheDocument();
  });

  it('narrows the lists by category and by phrase', async () => {
    const user = userEvent.setup();
    seedTasks();
    renderTime();
    const panel = await openPanel(user);

    await user.click(panel.getByRole('button', { name: 'Dom' }));
    expect(screen.getByRole('button', detailsOf('Alfa domowe'))).toBeVisible();
    expect(
      screen.queryByRole('button', detailsOf('Otwarte')),
    ).not.toBeInTheDocument();

    await user.type(panel.getByLabelText('Szukaj w zadaniach'), 'xyz');
    expect(
      await screen.findByRole('heading', {
        name: /Brak wyników/,
        hidden: true,
      }),
    ).toBeVisible();
  });

  it('names the filters in the empty state and offers to clear them', async () => {
    const user = userEvent.setup();
    seedTasks();
    renderTime();
    const panel = await openPanel(user);
    await user.click(panel.getByRole('button', { name: 'Zdrowie' }));
    await user.click(panel.getByRole('button', { name: /^Pokaż zadania/ }));

    expect(
      await screen.findByRole('heading', { name: 'Brak wyników: Zdrowie' }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Dodaj zadanie' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));

    expect(
      await screen.findByRole('button', detailsOf('Otwarte')),
    ).toBeVisible();
    expect(params().get('cat')).toBeNull();
  });

  it('sorts by name instead of time', async () => {
    const user = userEvent.setup();
    backend.seed([
      task({ id: 't-1', title: 'Bravo', at: '08:00' }),
      task({ id: 't-2', title: 'Alfa', at: '09:00' }),
    ]);
    renderTime();
    const listed = () =>
      screen
        .getAllByRole('button', { name: /^Szczegóły zadania/, hidden: true })
        .map((button) => button.getAttribute('aria-label'));
    const panel = await openPanel(user);
    expect(listed()).toEqual([
      'Szczegóły zadania: Bravo',
      'Szczegóły zadania: Alfa',
    ]);

    await user.click(panel.getByRole('radio', { name: 'Nazwa' }));

    expect(listed()).toEqual([
      'Szczegóły zadania: Alfa',
      'Szczegóły zadania: Bravo',
    ]);
  });

  it('flips the sort direction from the panel', async () => {
    const user = userEvent.setup();
    backend.seed([
      task({ id: 't-1', title: 'Bravo', at: '08:00' }),
      task({ id: 't-2', title: 'Alfa', at: '09:00' }),
    ]);
    renderTime();
    const listed = () =>
      screen
        .getAllByRole('button', { name: /^Szczegóły zadania/, hidden: true })
        .map((button) => button.getAttribute('aria-label'));
    const panel = await openPanel(user);
    await user.click(panel.getByRole('radio', { name: 'Nazwa' }));

    await user.click(panel.getByRole('radio', { name: 'Malejąco' }));

    expect(listed()).toEqual([
      'Szczegóły zadania: Bravo',
      'Szczegóły zadania: Alfa',
    ]);
    expect(params().get('dir')).toBe('desc');
  });

  it('sorts by task key in natural order', async () => {
    const user = userEvent.setup();
    backend.seed([
      task({ id: 't-1', title: 'Dziesiąte', key: 'VYB-10', at: '08:00' }),
      task({ id: 't-2', title: 'Drugie', key: 'VYB-2', at: '09:00' }),
    ]);
    renderTime();
    const panel = await openPanel(user);

    await user.click(panel.getByRole('radio', { name: 'Klucz' }));

    expect(
      screen
        .getAllByRole('button', { name: /^Szczegóły zadania/, hidden: true })
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Szczegóły zadania: Drugie', 'Szczegóły zadania: Dziesiąte']);
  });

  it('groups by status from open to done', async () => {
    const user = userEvent.setup();
    backend.seed([
      task({ id: 't-1', title: 'Gotowe', at: '08:00', done: true }),
      task({ id: 't-2', title: 'Trwa', at: '09:00', inProgress: true }),
      task({ id: 't-3', title: 'Nowe', at: '10:00' }),
    ]);
    renderTime();
    const panel = await openPanel(user);

    await user.click(panel.getByRole('radio', { name: 'Status' }));

    expect(
      screen
        .getAllByRole('button', { name: /^Szczegóły zadania/, hidden: true })
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Szczegóły zadania: Nowe',
      'Szczegóły zadania: Trwa',
      'Szczegóły zadania: Gotowe',
    ]);
  });

  it('offers every status, the user steps included, and narrows by one', async () => {
    const user = userEvent.setup();
    backend.statuses([
      { id: 'in_progress', name: 'W trakcie' },
      { id: 'tstatus-review', name: 'Review' },
    ]);
    backend.seed([
      task({ id: 't-1', title: 'Pisane', inProgress: true }),
      task({
        id: 't-2',
        title: 'Oceniane',
        inProgress: true,
        statusId: 'tstatus-review',
      }),
    ]);
    renderTime();
    await screen.findByRole('button', detailsOf('Pisane'));
    const panel = await openPanel(user);
    const chips = within(panel.getByRole('group', { name: 'Status' }));
    expect(
      chips.getAllByRole('button').map((chip) => chip.textContent),
    ).toEqual(['Do zrobienia', 'W trakcie', 'Review', 'Zrobione']);

    await user.click(chips.getByRole('button', { name: 'Review' }));

    expect(screen.getByRole('button', detailsOf('Oceniane'))).toBeVisible();
    expect(
      screen.queryByRole('button', detailsOf('Pisane')),
    ).not.toBeInTheDocument();
    expect(params().get('status')).toBe('tstatus-review');
  });

  it('keeps every step for a link saved as "started"', async () => {
    backend.statuses([
      { id: 'in_progress', name: 'W trakcie' },
      { id: 'tstatus-review', name: 'Review' },
    ]);
    backend.seed([
      task({ id: 't-1', title: 'Nowe' }),
      task({ id: 't-2', title: 'Pisane', inProgress: true }),
      task({
        id: 't-3',
        title: 'Oceniane',
        inProgress: true,
        statusId: 'tstatus-review',
      }),
    ]);
    renderTime('day', '2026-10-20', '&status=started');

    expect(
      await screen.findByRole('button', detailsOf('Oceniane')),
    ).toBeVisible();
    expect(screen.getByRole('button', detailsOf('Pisane'))).toBeVisible();
    expect(
      screen.queryByRole('button', detailsOf('Nowe')),
    ).not.toBeInTheDocument();
  });

  it('ignores a status that no longer exists', async () => {
    seedTasks();
    renderTime('day', '2026-10-20', '&status=tstatus-removed');

    expect(
      await screen.findByRole('button', detailsOf('Otwarte')),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Filtry' })).toBeVisible();
  });

  it('restores filters from the link', async () => {
    seedTasks();
    renderTime('day', '2026-10-20', '&status=done');

    expect(
      await screen.findByRole('button', detailsOf('Zrobione')),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', detailsOf('Otwarte')),
    ).not.toBeInTheDocument();
  });

  it('clears all filters with one button', async () => {
    const user = userEvent.setup();
    seedTasks();
    renderTime('day', '2026-10-20', '&status=done&sort=title');
    const panel = await openPanel(user);

    await user.click(panel.getByRole('button', { name: 'Wyczyść' }));

    expect(
      await screen.findByRole('button', detailsOf('Otwarte')),
    ).toBeVisible();
    expect(params().get('status')).toBeNull();
    expect(params().get('sort')).toBeNull();
  });

  it('marks category chips with their icon in the category color', async () => {
    const user = userEvent.setup();
    seedTasks();
    renderTime();
    const panel = await openPanel(user);

    const chip = panel.getByRole('button', { name: 'Dom' });

    expect(chip.querySelector('svg')).toBeInTheDocument();
    expect(chip.querySelector<HTMLElement>('[style]')).toHaveStyle({
      color: '#c2410c',
    });
  });

  it('marks priority chips with the pips of their level', async () => {
    const user = userEvent.setup();
    seedTasks();
    renderTime();
    const panel = await openPanel(user);

    const chip = panel.getByRole('button', { name: 'Wysoki' });

    expect(chip.querySelector('[data-level="high"]')).toBeInTheDocument();
  });
});

describe('task order in the day view', () => {
  const listed = () =>
    screen
      .getAllByRole('button', { name: /^Szczegóły zadania/, hidden: true })
      .map((button) => button.getAttribute('aria-label'));

  it('orders timed tasks by the hour, not by creation', async () => {
    backend.seed([
      task({ id: 't-1', title: 'Wieczór', at: '18:30' }),
      task({ id: 't-2', title: 'Rano', at: '07:15' }),
      task({ id: 't-3', title: 'Południe', at: '12:00' }),
    ]);
    renderTime();

    await screen.findAllByRole('button', { name: /^Szczegóły zadania/ });

    expect(listed()).toEqual([
      'Szczegóły zadania: Rano',
      'Szczegóły zadania: Południe',
      'Szczegóły zadania: Wieczór',
    ]);
  });

  it('sorts by name across timed and whole-day tasks', async () => {
    backend.seed([
      task({ id: 't-1', title: 'Cały dzień Alfa', at: null }),
      task({ id: 't-2', title: 'Bravo', at: '08:00' }),
      task({ id: 't-3', title: 'Zebra', at: null }),
    ]);
    renderTime('day', '2026-10-20', '&sort=title');

    await screen.findAllByRole('button', { name: /^Szczegóły zadania/ });

    expect(listed()).toEqual([
      'Szczegóły zadania: Bravo',
      'Szczegóły zadania: Cały dzień Alfa',
      'Szczegóły zadania: Zebra',
    ]);
  });

  it('keeps the filters after leaving the view and after a reload', async () => {
    const user = userEvent.setup();
    seedTasks();
    const first = renderTime();
    const panel = await openPanel(user);
    await user.click(panel.getByRole('button', { name: 'Do zrobienia' }));
    first.unmount();

    // Back on the view with a clean URL: the choice is still there.
    window.history.replaceState(null, '', '/app/time/?date=2026-10-20');
    renderTime();

    expect(
      await screen.findByRole('button', { name: 'Filtry, aktywne: 1' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', detailsOf('Zrobione')),
    ).not.toBeInTheDocument();
  });

  it('counts only the tasks of the shown period and follows its change', async () => {
    const user = userEvent.setup();
    backend.seed([
      task({ id: 't-1', title: 'Dziś jeden', day: '2026-10-20' }),
      task({ id: 't-2', title: 'Dziś dwa', day: '2026-10-20', at: '11:00' }),
      task({ id: 't-3', title: 'Jutro', day: '2026-10-21' }),
    ]);
    renderTime();
    const panel = await openPanel(user);

    const period = panel.getByRole('group', { name: 'Okres filtrów' });
    expect(
      within(period).getByRole('button', { name: /^Wybierz dzień: / }),
    ).toBeVisible();
    expect(
      await panel.findByRole('button', { name: 'Pokaż zadania: 2' }),
    ).toBeVisible();

    await user.click(
      within(period).getByRole('button', { name: 'Następny okres' }),
    );

    expect(
      await panel.findByRole('button', { name: 'Pokaż zadania: 1' }),
    ).toBeVisible();
  });
});

describe('week days emptied by filters', () => {
  const seedWeek = () =>
    backend.seed([
      task({ id: 't-1', title: 'Raport', day: '2026-10-20' }),
      task({
        id: 't-2',
        title: 'Zakupy',
        day: '2026-10-21',
        categoryId: 'home',
      }),
    ]);

  it('names the filters and counts the hidden tasks instead of a free day', async () => {
    seedWeek();
    renderTime('week', TODAY, '&cat=work');

    expect(
      await screen.findByRole('heading', { name: 'Brak wyników: Praca' }),
    ).toBeVisible();
    expect(
      screen.getAllByText('Filtry ukrywają: 1 zadanie.').length,
    ).toBeGreaterThan(0);
    // Days with nothing planned at all stay free: five of the seven.
    expect(
      screen.getAllByRole('heading', { name: 'Wolny dzień' }),
    ).toHaveLength(5);
  });

  it('brings the hidden tasks back once the filters are cleared', async () => {
    const user = userEvent.setup();
    seedWeek();
    renderTime('week', TODAY, '&cat=work&sort=title');

    const [clear] = await screen.findAllByRole('button', {
      name: 'Wyczyść filtry',
    });
    await user.click(clear!);

    expect(
      (await screen.findAllByRole('button', detailsOf('Zakupy'))).length,
    ).toBeGreaterThan(0);
    expect(params().get('cat')).toBeNull();
    expect(params().get('sort')).toBe('title');
  });
});
