import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { task, setupTimeBackend } from './time-backend';
import { openEditor } from './edit-task';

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

  it('splits the day into regular and recurring tiles grouped per category', async () => {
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
    ).toEqual(['Praca', 'Dom']);
    expect(
      within(plan.getByRole('region', { name: 'Praca' }))
        .getAllByRole('button', { name: /^Szczegóły zadania:/ })
        .map((b) => b.textContent),
    ).toEqual(['Raport', 'Spotkanie']);
    const recurring = within(
      screen.getByRole('region', { name: 'Zadania cykliczne' }),
    );
    expect(recurring.getByRole('region', { name: 'Zdrowie' })).toBeVisible();
    expect(recurring.getByText('Ćwiczenia')).toBeVisible();
    expect(plan.queryByText('Ćwiczenia')).toBeNull();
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

  it('explains why loading failed', async () => {
    backend.state.failReads = true;

    renderTime();

    expect(
      await screen.findByText('Nie udało się wczytać zadań'),
    ).toBeVisible();
    expect(screen.getByText('TIME_LOAD')).toBeVisible();
    expect(screen.getByText('Database unavailable')).toBeVisible();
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

describe('time swipe', () => {
  const swipe = (target: HTMLElement, from: number, to: number) => {
    fireEvent.touchStart(target, {
      touches: [{ clientX: from, clientY: 200 }],
    });
    fireEvent.touchEnd(target, {
      changedTouches: [{ clientX: to, clientY: 205 }],
    });
  };

  it('swipes left to the next day and right back', async () => {
    backend.seed([
      task(),
      task({ id: 't-2', title: 'Jutro', day: '2026-10-21' }),
    ]);
    renderTime();
    await row('Raport miesięczny');
    const main = screen.getByRole('main');

    swipe(main, 500, 100);
    expect(await row('Jutro')).toBeVisible();
    expect(window.location.search).toContain('date=2026-10-21');

    swipe(main, 100, 500);
    expect(await row('Raport miesięczny')).toBeVisible();
    expect(window.location.search).toContain('date=2026-10-20');
  });

  it('moves the content with the finger', async () => {
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 250, clientY: 202 }] });

    const [filters, data] = Array.from(main.children) as HTMLElement[];
    expect(data!.style.transform).toBe('translateX(-50px)');
    expect(filters!.style.transform).toBe('');
  });

  it('shows the real tasks of the next day while dragging left', async () => {
    backend.seed([
      task(),
      task({ id: 't-2', title: 'Jutro', day: '2026-10-21' }),
    ]);
    renderTime();
    await row('Raport miesięczny');
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 200, clientY: 100 }] });

    const neighbour = main.querySelector<HTMLElement>('[inert]')!;
    expect(within(neighbour).getByText('Jutro')).toBeInTheDocument();
    expect(within(neighbour).queryByText('Raport miesięczny')).toBeNull();
  });

  it('shows the real tasks of the previous week while dragging right', async () => {
    backend.seed([
      task({ id: 't-2', title: 'Zeszły tydzień', day: '2026-10-14' }),
    ]);
    renderTime('week');
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 300, clientY: 100 }] });

    const neighbour = main.querySelector<HTMLElement>('[inert]')!;
    expect(
      within(neighbour).getAllByText('Zeszły tydzień')[0],
    ).toBeInTheDocument();
  });

  it('keeps a skeleton for a period past the read horizon', async () => {
    backend.seed([]);
    renderTime('day', '2026-12-31');
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 200, clientY: 100 }] });

    const neighbour = main.querySelector<HTMLElement>('[inert]')!;
    expect(
      within(neighbour).queryByRole('heading', {
        name: 'Brak zadań',
        hidden: true,
      }),
    ).toBeNull();
    expect(neighbour.children.length).toBeGreaterThan(0);
  });

  it('snaps back on a short swipe', async () => {
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');
    const [, data] = Array.from(main.children) as HTMLElement[];
    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 250, clientY: 202 }] });

    fireEvent.touchEnd(main, {
      changedTouches: [{ clientX: 250, clientY: 202 }],
    });

    expect(data!.style.transform).toBe('');
    expect(window.location.search).toContain('date=2026-10-20');
  });

  it('ignores a swipe under a third of the width or a mostly vertical one', async () => {
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');

    swipe(main, 300, 100);
    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(main, {
      changedTouches: [{ clientX: 150, clientY: 400 }],
    });

    expect(window.location.search).toContain('date=2026-10-20');
  });

  it('opens a neighbouring day without asking for it again', async () => {
    const user = userEvent.setup();
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));

    await screen.findByText(/21 października 2026/);
    expect(backend.reads()).toHaveLength(1);
  });
});

describe('time task creation', () => {
  it('shows the new task at once and confirms with a toast', async () => {
    const user = userEvent.setup();
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Dodaj zadanie' }),
    );

    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByRole('textbox', { name: 'Nazwa' }), 'Kurs');
    await user.click(dialog.getByRole('combobox', { name: 'Priorytet' }));
    await user.click(await screen.findByRole('option', { name: 'Wysoki' }));
    await user.click(dialog.getByRole('switch', { name: 'Cały dzień' }));
    await user.click(dialog.getByRole('button', { name: 'Dodaj' }));

    expect(await row('Kurs')).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]).toMatchObject({
      body: {
        title: 'Kurs',
        categoryId: 'work',
        priorityId: 'high',
        day: '2026-10-20',
        at: '12:00',
        done: false,
      },
    });
  });

  it('starts a new task as a whole day', async () => {
    const user = userEvent.setup();
    renderTime();

    await user.click(
      await screen.findByRole('button', { name: 'Dodaj zadanie' }),
    );

    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByRole('switch', { name: 'Cały dzień' })).toBeChecked();
  });

  it('saves a whole-day task without an hour', async () => {
    const user = userEvent.setup();
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Dodaj zadanie' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByRole('textbox', { name: 'Nazwa' }), 'Rachunek');

    await user.click(dialog.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({ at: null });
  });

  const addRejectedTask = async (user: ReturnType<typeof userEvent.setup>) => {
    backend.state.failWrites = true;
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Dodaj zadanie' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByRole('textbox', { name: 'Nazwa' }), 'Kurs');
    await user.click(dialog.getByRole('button', { name: 'Dodaj' }));
    return within(await screen.findByRole('alert'));
  };

  it('rolls the task back when the server rejects it', async () => {
    const user = userEvent.setup();

    const toast = await addRejectedTask(user);

    expect(toast.getByText('Nie udało się dodać zadania')).toBeVisible();
    expect(toast.getByText('TASK_CREATE_FAILED')).toBeVisible();
    expect(toast.getByText('Database unavailable')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Szczegóły zadania: Kurs/ }),
    ).toBeNull();
  });

  it('adds the task after the retry once the server accepts it', async () => {
    const user = userEvent.setup();
    const toast = await addRejectedTask(user);
    backend.state.failWrites = false;

    await user.click(toast.getByRole('button', { name: /ponownie|Ponów/i }));

    expect(await row('Kurs')).toBeVisible();
  });
});

describe('time task maintenance', () => {
  it('shows a task as in progress after the first click on its advance button', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    const box = await screen.findByRole('button', {
      name: 'Następny krok: Raport miesięczny',
    });

    await user.click(box);

    expect(within(box.closest('li')!).getByText('W trakcie')).toBeVisible();
  });

  it('marks a task done and saves it', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    const box = await screen.findByRole('button', {
      name: 'Następny krok: Raport miesięczny',
    });

    await user.click(box);
    await user.click(box);

    expect(box).toHaveAccessibleName('Otwórz ponownie: Raport miesięczny');
    await waitFor(() => expect(backend.writes()).toHaveLength(2));
    expect(backend.writes()[1]).toMatchObject({
      body: { id: 't-1', done: true, inProgress: false },
    });
  });

  it('cycles a task through todo, in progress, done and back', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();

    const box = await screen.findByRole('button', {
      name: 'Następny krok: Raport miesięczny',
    });
    await user.click(box);
    await user.click(box);
    await user.click(box);

    expect(box).toHaveAccessibleName('Następny krok: Raport miesięczny');
    await waitFor(() => expect(backend.writes()).toHaveLength(3));
    expect(backend.writes().map((w) => w.body)).toMatchObject([
      { inProgress: true, done: false },
      { inProgress: false, done: true },
      { inProgress: false, done: false },
    ]);
  });

  it('marks a task in progress, shows it and saves it', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();

    await user.click(
      await screen.findByRole('button', {
        name: 'Następny krok: Raport miesięczny',
      }),
    );

    expect(
      within((await row('Raport miesięczny')).closest('li')!).getByText(
        'W trakcie',
      ),
    ).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]).toMatchObject({
      body: { id: 't-1', inProgress: true, done: false },
    });
  });

  it('finishing a task in progress clears the in progress mark', async () => {
    const user = userEvent.setup();
    backend.seed([task({ inProgress: true })]);
    renderTime();

    await user.click(
      await screen.findByRole('button', {
        name: 'Następny krok: Raport miesięczny',
      }),
    );

    expect(
      within((await row('Raport miesięczny')).closest('li')!).queryByText(
        'W trakcie',
      ),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]).toMatchObject({
      body: { id: 't-1', done: true, inProgress: false },
    });
  });

  it('edits the title and moves the task to another day', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await openEditor(user, 'Raport miesięczny');

    const dialog = within(await screen.findByRole('dialog'));
    const title = dialog.getByRole('textbox', { name: 'Nazwa' });
    await user.clear(title);
    await user.type(title, 'Raport roczny');
    await user.click(dialog.getByRole('button', { name: 'Zapisz' }));

    expect(await row('Raport roczny')).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({
      id: 't-1',
      title: 'Raport roczny',
    });
  });

  it('restores a task whose change the server rejected', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.failWrites = true;
    renderTime();

    const box = await screen.findByRole('button', {
      name: 'Następny krok: Raport miesięczny',
    });
    await user.click(box);

    const toast = within(await screen.findByRole('alert'));
    expect(toast.getByText('TASK_UPDATE_FAILED')).toBeVisible();
    expect(box).toHaveAccessibleName('Następny krok: Raport miesięczny');
  });

  const askToDeleteTask = async (user: ReturnType<typeof userEvent.setup>) => {
    backend.seed([task()]);
    renderTime();
    await openEditor(user, 'Raport miesięczny');
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Usuń',
      }),
    );
  };

  it('asks before deleting a task', async () => {
    const user = userEvent.setup();

    await askToDeleteTask(user);

    expect(await screen.findByText('Usunąć zadanie?')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('deletes a task after confirmation', async () => {
    const user = userEvent.setup();
    await askToDeleteTask(user);
    await screen.findByText('Usunąć zadanie?');

    await user.click(
      within(screen.getAllByRole('dialog').at(-1)!).getByRole('button', {
        name: 'Usuń',
      }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /Szczegóły zadania: Raport/ }),
      ).toBeNull(),
    );
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
  });

  it('lets the last deleted task leave before the empty state shows', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      })),
    );
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await openEditor(user, 'Raport miesięczny');
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Usuń',
      }),
    );
    await user.click(
      within(screen.getAllByRole('dialog').at(-1)!).getByRole('button', {
        name: 'Usuń',
      }),
    );

    expect(screen.queryByRole('heading', { name: 'Brak zadań' })).toBeNull();
    expect(
      await screen.findByRole('heading', { name: 'Brak zadań' }),
    ).toBeVisible();
    vi.unstubAllGlobals();
  });

  it('opens details, not the editor, when the row is clicked', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();

    await user.click(
      await screen.findByRole('button', {
        name: 'Szczegóły zadania: Raport miesięczny',
      }),
    );

    expect(
      await screen.findByRole('dialog', { name: 'Szczegóły zadania' }),
    ).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('moves a task to tomorrow from the menu', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Przenieś: Raport miesięczny',
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Przenieś' }));

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({
      id: 't-1',
      day: '2026-10-21',
    });
  });

  it.each([
    [/^Wcześniejszy dzień/, '2026-10-19'],
    [/^Następny tydzień/, '2026-10-26'],
    [/^Wcześniejszy tydzień/, '2026-10-12'],
    [/^Następny miesiąc/, '2026-11-20'],
    [/^Wcześniejszy miesiąc/, '2026-09-20'],
  ])('moves a task by %s', async (choice, day) => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Przenieś: Raport miesięczny',
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('radio', { name: choice }));
    await user.click(dialog.getByRole('button', { name: 'Przenieś' }));

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({ day });
  });

  it('moves a task to a custom day', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Przenieś: Raport miesięczny',
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('radio', { name: /^Własny/ }));
    fireEvent.change(dialog.getByLabelText('Wybrany dzień'), {
      target: { value: '2026-12-24' },
    });
    await user.click(dialog.getByRole('button', { name: 'Przenieś' }));

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({ day: '2026-12-24' });
  });

  it('keeps the task where it is when the move is cancelled', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Przenieś: Raport miesięczny',
      }),
    );
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Anuluj',
      }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(backend.writes()).toHaveLength(0);
  });

  it('puts a task in the backlog from the menu', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Wrzuć do backlogu: Raport miesięczny',
      }),
    );

    expect(
      screen.queryByRole('button', { name: 'Więcej: Raport miesięczny' }),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Backlog, zadań: 1' }),
    ).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
  });

  it('keeps the task on the board when the backlog move fails', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.failWrites = true;
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Wrzuć do backlogu: Raport miesięczny',
      }),
    );

    expect(await screen.findByText('TASK_BACKLOG_FAILED')).toBeVisible();
    expect(await row('Raport miesięczny')).toBeVisible();
  });

  it('offers no backlog move for a task made by a series', async () => {
    const user = userEvent.setup();
    backend.seed([task({ recurringId: 'r-1' })]);
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
    );

    expect(
      await screen.findByRole('menuitem', {
        name: 'Przenieś: Raport miesięczny',
      }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: /^Wrzuć do backlogu/ }),
    ).toBeNull();
  });

  it('keeps the task when deleting fails', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.failWrites = true;
    renderTime();
    await openEditor(user, 'Raport miesięczny');
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Usuń',
      }),
    );
    await screen.findByText('Usunąć zadanie?');
    await user.click(
      within(screen.getAllByRole('dialog').at(-1)!).getByRole('button', {
        name: 'Usuń',
      }),
    );

    expect(await screen.findByText('TASK_DELETE_FAILED')).toBeVisible();
    expect(await row('Raport miesięczny')).toBeVisible();
  });
});

describe('time views', () => {
  it('week lists each day with its tasks', async () => {
    backend.seed([
      task(),
      task({ id: 't-2', title: 'Siłownia', day: '2026-10-22', at: '18:00' }),
    ]);
    renderTime('week');

    expect((await screen.findAllByText('Siłownia')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Raport miesięczny').length).toBeGreaterThan(0);
  });

  it('month counts tasks per day', async () => {
    backend.seed([task(), task({ id: 't-2', title: 'Drugie' })]);
    renderTime('month');

    expect(
      await screen.findByLabelText('wtorek, 20 października, 2 zadania'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('środa, 21 października, brak zadań'),
    ).toBeInTheDocument();
  });

  it('year counts tasks per month', async () => {
    backend.seed([task(), task({ id: 't-2', day: '2026-03-02' })]);
    renderTime('year');

    const october = (
      await screen.findByRole('heading', { name: 'Październik' })
    ).parentElement!;
    expect(within(october).getByText('1 zadanie')).toBeVisible();
    const march = screen.getByRole('heading', {
      name: 'Marzec',
    }).parentElement!;
    expect(within(march).getByText('1 zadanie')).toBeVisible();
  });
});

describe('time reloading', () => {
  it('moves to the next period at once, without a request or loading bar', async () => {
    const user = userEvent.setup();
    backend.seed([
      task(),
      task({ id: 't-2', title: 'Jutro', day: '2026-10-21' }),
    ]);
    renderTime();
    await row('Raport miesięczny');

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));

    expect(await row('Jutro')).toBeVisible();
    expect(screen.queryByText('Ładowanie danych')).toBeNull();
    expect(backend.reads()).toHaveLength(1);
  });

  it('reads again only past the horizon of recurring rules', async () => {
    const user = userEvent.setup();
    renderTime('month', '2026-12-01');
    await screen.findByRole('heading', { name: 'Brak zadań' });
    expect(backend.reads()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Poprzedni okres' }));
    await screen.findByRole('heading', { name: 'Brak zadań' });
    expect(backend.reads()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));
    await user.click(screen.getByRole('button', { name: 'Następny okres' }));

    await waitFor(() => expect(backend.reads()).toHaveLength(2));
    expect(queryParams(backend.reads()[1]!.url).get('to')).toBe('2027-12-31');
  });

  it('keeps the shown view when switching the date back and forth', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await row('Raport miesięczny');

    await user.click(screen.getByRole('button', { name: 'Poprzedni okres' }));
    expect(
      await screen.findByRole('heading', { name: 'Brak zadań' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));
    expect(await row('Raport miesięczny')).toBeVisible();
    expect(backend.reads()).toHaveLength(1);
  });

  it('drops the modal of a task that does not exist', async () => {
    renderTime('day', TODAY, '&modal=task-edit:gone');
    await screen.findByRole('heading', { name: 'Brak zadań' });

    await waitFor(() => expect(window.location.search).not.toContain('modal'));
  });
});

describe('time add on list item', () => {
  it('opens the form with the day of the item and whole day checked', async () => {
    const user = userEvent.setup();
    backend.seed([task({ day: '2026-10-21' })]);
    renderTime('week');
    await screen.findAllByRole('button', {
      name: 'Szczegóły zadania: Raport miesięczny',
    });

    await user.click(
      screen.getAllByRole('button', {
        name: /Dodaj zadanie na .*22 października/,
      })[0]!,
    );

    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByLabelText('Dzień')).toHaveValue('2026-10-22');
    expect(dialog.getByRole('switch', { name: 'Cały dzień' })).toBeChecked();
  });
});
