import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { backlogTask, setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const openBacklog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: /^Backlog/ }));
  return within(await screen.findByRole('dialog', { name: 'Backlog' }));
};

const closeBacklog = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Zamknij' }));

const modalsInUrl = () =>
  new URLSearchParams(window.location.search).getAll('modal');

describe('backlog grouping', () => {
  it('lists backlog tasks grouped per category', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([
      backlogTask({ id: 'b-1', title: 'Dentysta', categoryId: 'health' }),
      backlogTask({ id: 'b-2', title: 'Raport', categoryId: 'work' }),
      backlogTask({ id: 'b-3', title: 'Okulista', categoryId: 'health' }),
    ]);
    renderTime();

    const dialog = await openBacklog(user);

    const zdrowie = within(dialog.getByRole('region', { name: 'Zdrowie' }));
    expect(
      zdrowie.getAllByRole('button', { name: /^Szczegóły zadania:/ }),
    ).toHaveLength(2);
    expect(
      within(dialog.getByRole('region', { name: 'Praca' })).getByText('Raport'),
    ).toBeVisible();
  });
});

describe('backlog adding', () => {
  it('adds a task without a day from the add menu', async () => {
    const user = userEvent.setup();
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });

    await user.click(screen.getAllByRole('button', { name: /^Dodaj$/ })[0]!);
    await user.click(
      await screen.findByRole('menuitem', { name: 'Do backlogu' }),
    );
    const form = within(await screen.findByRole('dialog'));
    await user.type(form.getByLabelText('Nazwa'), 'Umówić dentystę');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      screen.getByRole('button', { name: 'Backlog, zadań: 1' }),
    ).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    const [write] = backend.writes();
    expect(write!.body).toMatchObject({
      title: 'Umówić dentystę',
      categoryId: 'work',
      priorityId: 'medium',
    });
    expect(write!.body).not.toHaveProperty('day');
    expect(write!.body).not.toHaveProperty('at');
  });

  it('asks for a name before adding', async () => {
    const user = userEvent.setup();
    renderTime('day', TODAY, '&modal=backlog-new');

    const form = within(await screen.findByRole('dialog'));
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await form.findByText('Podaj nazwę zadania.')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('clears the name with the x button', async () => {
    const user = userEvent.setup();
    renderTime('day', TODAY, '&modal=backlog-new');

    const form = within(await screen.findByRole('dialog'));
    const name = form.getByLabelText('Nazwa');
    await user.type(name, 'Coś');
    await user.click(form.getByRole('button', { name: /^Wyczyść/ }));

    expect(name).toHaveValue('');
    expect(name).toHaveFocus();
  });

  it('keeps the backlog out of the board and restores it on a failed add', async () => {
    const user = userEvent.setup();
    backend.state.failWrites = true;
    renderTime('day', TODAY, '&modal=backlog-new');

    const form = within(await screen.findByRole('dialog'));
    await user.type(form.getByLabelText('Nazwa'), 'Zadanie');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await screen.findByText('BACKLOG_CREATE_FAILED')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Backlog' })).toBeVisible();
  });
});

describe('backlog list', () => {
  it('shows an empty state', async () => {
    const user = userEvent.setup();
    renderTime();

    const list = await openBacklog(user);

    expect(
      await list.findByRole('heading', { name: 'Backlog jest pusty' }),
    ).toBeVisible();
  });

  it('opens the add form from the empty state', async () => {
    const user = userEvent.setup();
    renderTime();
    const list = await openBacklog(user);
    await list.findByRole('heading', { name: 'Backlog jest pusty' });

    await user.click(list.getByRole('button', { name: 'Dodaj do backlogu' }));

    expect(
      await screen.findByText('Zadanie bez terminu. Dzień wybierzesz później.'),
    ).toBeVisible();
  });

  it('opens the add form from the button under a long list', async () => {
    const user = userEvent.setup();
    backend.seedBacklog(
      Array.from({ length: 15 }, (_, i) =>
        backlogTask({ id: `b-${i}`, title: `Zadanie ${i}` }),
      ),
    );
    renderTime();
    const list = await openBacklog(user);
    await list.findByText('Zadanie 14');

    await user.click(list.getByRole('button', { name: 'Dodaj do backlogu' }));

    expect(modalsInUrl()).toEqual(['backlog', 'backlog-new']);
  });

  it('lists waiting tasks and keeps the list in the address', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([
      backlogTask(),
      backlogTask({ id: 'b-2', title: 'Kupić prezent' }),
    ]);
    renderTime();

    const list = await openBacklog(user);

    expect(await list.findByText('Umówić dentystę')).toBeVisible();
    expect(list.getByText('Kupić prezent')).toBeVisible();
    expect(modalsInUrl()).toEqual(['backlog']);
  });

  it('opens from a link to the list', async () => {
    backend.seedBacklog([backlogTask()]);
    renderTime('day', TODAY, '&modal=backlog');

    expect(
      await screen.findByRole('dialog', { name: 'Backlog' }),
    ).toBeVisible();
  });

  it('shows no board tasks for backlog items', async () => {
    backend.seedBacklog([backlogTask()]);
    renderTime();

    expect(
      await screen.findByRole('heading', { name: 'Brak zadań' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /^Szczegóły zadania:/ }),
    ).toBeNull();
  });
});

const pickFromMenu = async (
  user: ReturnType<typeof userEvent.setup>,
  list: ReturnType<typeof within>,
  item: string,
  title = 'Umówić dentystę',
) => {
  await user.click(
    await list.findByRole('button', { name: `Więcej: ${title}` }),
  );
  await user.click(
    await screen.findByRole('menuitem', { name: `${item}: ${title}` }),
  );
};

const moveFromMenu = async (
  user: ReturnType<typeof userEvent.setup>,
  list: ReturnType<typeof within>,
  choice: RegExp | string,
  day?: string,
  title = 'Umówić dentystę',
) => {
  await user.click(
    await list.findByRole('button', { name: `Więcej: ${title}` }),
  );
  await user.click(
    await screen.findByRole('menuitem', { name: `Przenieś: ${title}` }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: /Przenieść/ }),
  );
  await user.click(dialog.getByRole('radio', { name: choice }));
  if (day !== undefined)
    fireEvent.change(dialog.getByLabelText('Wybrany dzień'), {
      target: { value: day },
    });
  await user.click(dialog.getByRole('button', { name: 'Przenieś' }));
};

describe('backlog moving', () => {
  it('puts a task on today with a custom day', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);

    await moveFromMenu(user, list, /^Własny/, TODAY);

    expect(
      await list.findByRole('heading', { name: 'Backlog jest pusty' }),
    ).toBeVisible();
    await closeBacklog(user);
    expect(
      await screen.findByRole('button', {
        name: 'Szczegóły zadania: Umówić dentystę',
      }),
    ).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    const [write] = backend.writes();
    expect(write!.body).toMatchObject({ day: TODAY, at: null, done: false });
  });

  it('puts a task on tomorrow', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);

    await moveFromMenu(user, list, /^Następny dzień/);

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({ day: '2026-10-21' });
  });

  it('puts a task on the next week', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);

    await moveFromMenu(user, list, /^Następny tydzień/);

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({ day: '2026-10-26' });
  });

  it('keeps the task in the backlog when moving fails', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    backend.state.failWrites = true;
    renderTime();
    const list = await openBacklog(user);

    await moveFromMenu(user, list, /^Własny/, TODAY);

    expect(await screen.findByText('BACKLOG_MOVE_FAILED')).toBeVisible();
    expect(await list.findByText('Umówić dentystę')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /^Następny krok:/ }),
    ).toBeNull();
  });

  it('keeps board tasks next to the moved one in time order', async () => {
    const user = userEvent.setup();
    backend.seed([task({ title: 'Raport', at: '09:00' })]);
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);

    await moveFromMenu(user, list, /^Własny/, TODAY);

    await closeBacklog(user);
    const rows = await screen.findAllByRole('button', {
      name: /^Szczegóły zadania:/,
    });
    expect(rows.map((b) => b.textContent)).toEqual([
      'Raport',
      'Umówić dentystę',
    ]);
  });
});

describe('backlog on another day', () => {
  it('shows a task moved to tomorrow once that day is opened', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);

    await moveFromMenu(user, list, /^Następny dzień/);
    await closeBacklog(user);
    await user.click(screen.getByRole('button', { name: 'Następny okres' }));

    expect(
      await screen.findByRole('button', {
        name: 'Szczegóły zadania: Umówić dentystę',
      }),
    ).toBeVisible();
  });
});

describe('backlog filters', () => {
  it('lists only backlog tasks matching the applied filters', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([
      backlogTask({ id: 'b-1', title: 'Dentysta', categoryId: 'health' }),
      backlogTask({ id: 'b-2', title: 'Raport', categoryId: 'work' }),
    ]);
    renderTime('day', TODAY, '&q=raport');

    const dialog = await openBacklog(user);

    expect(await dialog.findByText('Raport')).toBeVisible();
    expect(dialog.queryByText('Dentysta')).toBeNull();
  });

  it('says nothing matches when filters hide every backlog task', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask({ title: 'Dentysta' })]);
    renderTime('day', TODAY, '&q=xyz');

    const dialog = await openBacklog(user);

    expect(
      await dialog.findByRole('heading', { name: /^Brak wyników: „xyz”/ }),
    ).toBeVisible();
    expect(dialog.queryByText('Dentysta')).toBeNull();
  });
});

describe('backlog order', () => {
  it('lists the highest priority first, ties in saved order', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([
      backlogTask({ id: 'b-1', title: 'Niski', priorityId: 'low' }),
      backlogTask({ id: 'b-2', title: 'Wysoki', priorityId: 'high' }),
      backlogTask({ id: 'b-3', title: 'Niski drugi', priorityId: 'low' }),
    ]);
    renderTime();
    const list = await openBacklog(user);

    const rows = await list.findAllByRole('button', {
      name: /^Szczegóły zadania:/,
    });
    expect(rows.map((b) => b.textContent)).toEqual([
      'Wysoki',
      'Niski',
      'Niski drugi',
    ]);
  });
});

describe('backlog editing', () => {
  it('opens the edit form of a backlog task with its name', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);

    await pickFromMenu(user, list, 'Edytuj zadanie z backlogu');

    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj zadanie z backlogu' }),
    );
    expect(modalsInUrl()).toEqual(['backlog', 'backlog-edit:b-1']);
    expect(form.getByLabelText('Nazwa')).toHaveValue('Umówić dentystę');
  });

  it('edits a task and keeps it in the backlog', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);
    await pickFromMenu(user, list, 'Edytuj zadanie z backlogu');
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj zadanie z backlogu' }),
    );
    const name = form.getByLabelText('Nazwa');

    await user.clear(name);
    await user.type(name, 'Dentysta w piątek');
    await user.click(form.getByRole('combobox', { name: 'Kategoria' }));
    await user.click(await screen.findByRole('option', { name: 'Praca' }));
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    expect(await list.findByText('Dentysta w piątek')).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    const [write] = backend.writes();
    expect(write!.body).toMatchObject({
      title: 'Dentysta w piątek',
      categoryId: 'work',
    });
    expect(write!.body).not.toHaveProperty('day');
  });

  it('restores the task when saving fails', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    backend.state.failWrites = true;
    renderTime('day', TODAY, '&modal=backlog&modal=backlog-edit:b-1');

    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj zadanie z backlogu' }),
    );
    const name = form.getByLabelText('Nazwa');
    await user.clear(name);
    await user.type(name, 'Inna nazwa');
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    expect(await screen.findByText('BACKLOG_UPDATE_FAILED')).toBeVisible();
    expect(await screen.findByText('Umówić dentystę')).toBeVisible();
  });
});

describe('backlog custom date', () => {
  it('moves a task to a picked day', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);

    await moveFromMenu(user, list, /^Własny/, '2026-10-30');

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({
      day: '2026-10-30',
      at: null,
    });
    expect(
      await list.findByRole('heading', { name: 'Backlog jest pusty' }),
    ).toBeVisible();
  });

  it('keeps the move button off until a custom day is picked', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);
    await user.click(
      await list.findByRole('button', { name: 'Więcej: Umówić dentystę' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Przenieś: Umówić dentystę',
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: /Przenieść/ }),
    );

    await user.click(dialog.getByRole('radio', { name: /^Własny/ }));

    expect(dialog.getByRole('button', { name: 'Przenieś' })).toBeDisabled();
  });
});

describe('backlog deleting', () => {
  it('asks before removing a backlog task', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);

    await pickFromMenu(user, list, 'Usuń');

    expect(await screen.findByText('Usunąć zadanie?')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('removes a backlog task after confirmation', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask()]);
    renderTime();
    const list = await openBacklog(user);
    await pickFromMenu(user, list, 'Usuń');
    await screen.findByText('Usunąć zadanie?');

    await user.click(
      within(screen.getAllByRole('dialog').at(-1)!).getByRole('button', {
        name: 'Usuń',
      }),
    );

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(
      await list.findByRole('heading', { name: 'Backlog jest pusty' }),
    ).toBeVisible();
  });
});

describe('move to today', () => {
  const openMenu = async (
    user: ReturnType<typeof userEvent.setup>,
    title: string,
  ) => {
    await user.click(
      await screen.findByRole('button', { name: `Więcej: ${title}` }),
    );
  };

  it('is offered on a task of another day', async () => {
    const user = userEvent.setup();
    backend.seed([task({ id: 't-9', title: 'Raport', day: '2026-10-22' })]);
    renderTime('day', '2026-10-22');

    await openMenu(user, 'Raport');

    expect(
      await screen.findByRole('menuitem', {
        name: 'Przenieś na dzisiaj: Raport',
      }),
    ).toBeVisible();
  });

  it('is hidden on a task of today', async () => {
    const user = userEvent.setup();
    backend.seed([task({ id: 't-9', title: 'Raport', day: TODAY })]);
    renderTime();

    await openMenu(user, 'Raport');

    expect(
      await screen.findByRole('menuitem', { name: /^Przenieś:/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: /Przenieś na dzisiaj/ }),
    ).toBeNull();
  });

  it('is always offered in the backlog', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([backlogTask({ id: 'b-1', title: 'Dentysta' })]);
    renderTime();
    await openBacklog(user);

    await openMenu(user, 'Dentysta');

    expect(
      await screen.findByRole('menuitem', {
        name: 'Przenieś na dzisiaj: Dentysta',
      }),
    ).toBeVisible();
  });
});

describe('backlog filters', () => {
  const seedMixed = () =>
    backend.seedBacklog([
      backlogTask({ id: 'b-1', title: 'Dentysta', categoryId: 'health' }),
      backlogTask({ id: 'b-2', title: 'Raport', categoryId: 'work' }),
    ]);

  it('counts only the backlog tasks the filters leave', async () => {
    seedMixed();
    renderTime('day', TODAY, '&q=Raport');

    expect(
      await screen.findByRole('button', { name: 'Backlog, zadań: 1' }),
    ).toBeVisible();
  });

  it('says filters narrow the backlog and resets them from there', async () => {
    const user = userEvent.setup();
    seedMixed();
    renderTime('day', TODAY, '&q=Raport');
    const list = await openBacklog(user);

    expect(list.getByRole('note')).toHaveTextContent(
      'Backlog zawężają filtry: „Raport”',
    );
    expect(list.queryByText('Dentysta')).toBeNull();
    await user.click(list.getByRole('button', { name: 'Resetuj filtry' }));

    expect(await list.findByText('Dentysta')).toBeVisible();
    expect(list.queryByRole('note')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Backlog, zadań: 2', hidden: true }),
    ).toBeVisible();
  });
});
