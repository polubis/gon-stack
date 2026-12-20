import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime } from './render-time';
import { task, setupTimeBackend } from './time-backend';
import { openEditor } from './edit-task';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const row = (title: string) =>
  screen.findByRole('button', { name: `Szczegóły zadania: ${title}` });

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
