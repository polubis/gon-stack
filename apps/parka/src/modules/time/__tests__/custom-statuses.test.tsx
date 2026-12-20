import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend, task } from './time-backend';
import { openEditor as openTaskEditor, setStep } from './edit-task';

const backend = setupTimeBackend();

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const REVIEW = { id: 'tstatus-review', name: 'Review' };

const item = async () =>
  within(
    (
      await screen.findByRole('button', {
        name: 'Szczegóły zadania: Raport miesięczny',
      })
    ).closest('li')!,
  );

const openEditor = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
  );
  await user.click(
    await screen.findByRole('menuitem', { name: 'Statusy zadań' }),
  );
  return screen.findByRole('dialog', { name: 'Statusy zadań' });
};

describe('custom task statuses', () => {
  it('shows the current steps first, between the fixed start and end', async () => {
    const user = userEvent.setup();
    renderTime();

    const dialog = within(await openEditor(user));

    expect(dialog.getByText('Do zrobienia')).toBeVisible();
    expect(
      dialog.getByRole('textbox', { name: 'Nazwa statusu 1' }),
    ).toHaveValue('W trakcie');
    expect(dialog.getByText('Zrobione')).toBeVisible();
    expect(
      dialog.getByRole('button', { name: 'Usuń status: W trakcie' }),
    ).toBeDisabled();
  });

  it('focuses the name of a freshly added step', async () => {
    const user = userEvent.setup();
    renderTime();

    const dialog = within(await openEditor(user));
    await user.click(dialog.getByRole('button', { name: 'Dodaj status' }));

    expect(
      dialog.getByRole('textbox', { name: 'Nazwa statusu 2' }),
    ).toHaveFocus();
  });

  it('saves a new step after the existing one', async () => {
    const user = userEvent.setup();
    renderTime();

    const dialog = within(await openEditor(user));
    await user.click(dialog.getByRole('button', { name: 'Dodaj status' }));
    await user.type(
      dialog.getByRole('textbox', { name: 'Nazwa statusu 2' }),
      'Review',
    );
    await user.click(dialog.getByRole('button', { name: 'Zapisz' }));

    expect(backend.writes()).toHaveLength(1);
    expect(backend.writes()[0]).toMatchObject({
      body: {
        statuses: [
          { id: 'in_progress', name: 'W trakcie' },
          { id: expect.stringMatching(/^tstatus-/), name: 'Review' },
        ],
      },
    });
  });

  it('refuses an empty name', async () => {
    const user = userEvent.setup();
    renderTime();
    const dialog = within(await openEditor(user));
    await user.click(dialog.getByRole('button', { name: 'Dodaj status' }));

    await user.click(dialog.getByRole('button', { name: 'Zapisz' }));

    expect(await dialog.findByText('Podaj nazwę statusu.')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('refuses a repeated name', async () => {
    const user = userEvent.setup();
    renderTime();
    const dialog = within(await openEditor(user));
    await user.click(dialog.getByRole('button', { name: 'Dodaj status' }));
    await user.type(
      dialog.getByRole('textbox', { name: 'Nazwa statusu 2' }),
      'w trakcie',
    );

    await user.click(dialog.getByRole('button', { name: 'Zapisz' }));

    expect(
      await dialog.findByText('Status o takiej nazwie już istnieje.'),
    ).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('moves a step up and saves the new order', async () => {
    const user = userEvent.setup();
    backend.statuses([{ id: 'in_progress', name: 'W trakcie' }, REVIEW]);
    renderTime();

    const dialog = within(await openEditor(user));
    await user.click(
      dialog.getByRole('button', { name: 'Przesuń wyżej: Review' }),
    );
    await user.click(dialog.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({
      statuses: [{ id: REVIEW.id }, { id: 'in_progress' }],
    });
  });

  it('saves the custom step picked from the status menu', async () => {
    const user = userEvent.setup();
    backend.statuses([{ id: 'in_progress', name: 'W trakcie' }, REVIEW]);
    backend.seed([task()]);
    renderTime();
    await item();

    await setStep(user, 'Raport miesięczny', 'Review');

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({
      inProgress: true,
      statusId: REVIEW.id,
      done: false,
    });
  });

  it('offers every step of the workflow in the status menu', async () => {
    const user = userEvent.setup();
    backend.statuses([{ id: 'in_progress', name: 'W trakcie' }, REVIEW]);
    backend.seed([task()]);
    renderTime();
    await item();

    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Zmień status: Raport miesięczny',
      }),
    );

    expect(
      screen.getAllByRole('menuitemradio').map((option) => option.textContent),
    ).toEqual(['Do zrobienia', 'W trakcie', 'Review', 'Zrobione']);
  });

  it('sets a step from the task form', async () => {
    const user = userEvent.setup();
    backend.statuses([{ id: 'in_progress', name: 'W trakcie' }, REVIEW]);
    backend.seed([task()]);
    renderTime();

    await openTaskEditor(user, 'Raport miesięczny');
    await user.click(await screen.findByRole('combobox', { name: 'Status' }));
    await user.click(await screen.findByRole('option', { name: 'Review' }));
    await user.click(screen.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({
      id: 't-1',
      inProgress: true,
      statusId: REVIEW.id,
      done: false,
    });
  });
});

describe('task status cue', () => {
  it('tells the step as n/N with its name as the status changes', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    const row = await item();

    expect(row.getByText('Status: 1/3 Do zrobienia')).toBeInTheDocument();

    await setStep(user, 'Raport miesięczny', 'W trakcie');
    expect(row.getByText('Status: 2/3 W trakcie')).toBeInTheDocument();

    await setStep(user, 'Raport miesięczny', 'Zrobione');
    expect(row.getByText('Status: 3/3 Zrobione')).toBeInTheDocument();
  });

  it('counts a custom step in the n/N cue', async () => {
    const user = userEvent.setup();
    backend.statuses([{ id: 'in_progress', name: 'W trakcie' }, REVIEW]);
    backend.seed([task()]);
    renderTime();
    const row = await item();

    expect(row.getByText('Status: 1/4 Do zrobienia')).toBeInTheDocument();
    await setStep(user, 'Raport miesięczny', 'Review');

    expect(row.getByText('Status: 3/4 Review')).toBeInTheDocument();
  });
});
