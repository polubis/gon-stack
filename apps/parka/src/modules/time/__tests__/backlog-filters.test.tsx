import { screen, within } from '@testing-library/react';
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
      await screen.findByRole('button', { name: 'Backlog 1 (liczba zadań)' }),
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
      screen.getByRole('button', {
        name: 'Backlog 2 (liczba zadań)',
        hidden: true,
      }),
    ).toBeVisible();
  });
});
