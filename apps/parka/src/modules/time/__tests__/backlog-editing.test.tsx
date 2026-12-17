import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { backlogTask, setupTimeBackend } from './time-backend';
import { pickFromMenu, moveFromMenu } from './backlog-menu';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const openBacklog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: /^Backlog/ }));
  return within(await screen.findByRole('dialog', { name: 'Backlog' }));
};

const modalsInUrl = () =>
  new URLSearchParams(window.location.search).getAll('modal');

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
