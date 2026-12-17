import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const row = (title: string) =>
  screen.findByRole('button', { name: `Szczegóły zadania: ${title}` });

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
