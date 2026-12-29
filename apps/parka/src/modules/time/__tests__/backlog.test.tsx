import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { backlogTask, setupTimeBackend } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const openBacklog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: /^Backlog/ }));
  return within(await screen.findByRole('dialog', { name: 'Backlog' }));
};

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
      screen.getByRole('button', { name: 'Backlog 1 (liczba zadań)' }),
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

describe('backlog after a failed load', () => {
  const dialog = () => screen.findByRole('dialog', { name: 'Backlog' });
  const emptyHeading = () => screen.queryByText('Backlog jest pusty');

  it('explains the failure instead of calling the backlog empty', async () => {
    backend.state.failReads = true;

    renderTime('day', TODAY, '&modal=backlog');

    const open = within(await dialog());
    expect(
      await open.findByText('Nie udało się wczytać backlogu'),
    ).toBeVisible();
    expect(emptyHeading()).toBeNull();
  });

  it('shows loading, not the empty backlog, during a retry', async () => {
    const user = userEvent.setup();
    backend.state.failReads = true;
    renderTime('day', TODAY, '&modal=backlog');
    const open = within(await dialog());
    const retry = await open.findByRole('button', {
      name: 'Spróbuj ponownie',
    });
    backend.state.failReads = false;
    backend.state.delayMs = 200;

    await user.click(retry);

    expect(open.queryByRole('alert')).toBeNull();
    expect(emptyHeading()).toBeNull();
    expect(await open.findByText('Backlog jest pusty')).toBeVisible();
  });
});
