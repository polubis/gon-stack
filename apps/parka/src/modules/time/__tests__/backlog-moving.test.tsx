import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { backlogTask, setupTimeBackend, task } from './time-backend';
import { moveFromMenu } from './backlog-menu';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const openBacklog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: /^Backlog/ }));
  return within(await screen.findByRole('dialog', { name: 'Backlog' }));
};

const closeBacklog = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Zamknij' }));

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
