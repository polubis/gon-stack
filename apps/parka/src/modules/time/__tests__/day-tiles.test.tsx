import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const recurring = { recurringId: 'r-1', occurrenceDate: TODAY };

/** Enough tasks of both kinds for both tiles to fold. */
const seedFull = () =>
  backend.seed(
    Array.from({ length: 7 }, (_, i) => [
      task({ id: `t-${i}`, title: `Zwykłe ${i}` }),
      task({
        ...recurring,
        id: `c-${i}`,
        title: `Cykliczne ${i}`,
        categoryId: 'health',
      }),
    ]).flat(),
  );

const tile = (name: string) =>
  within(screen.getByRole('region', { name: name }));

const showAll = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) => {
  await screen.findByRole('region', { name });
  await user.click(tile(name).getByRole('button', { name: 'Pokaż wszystkie' }));
};

describe('day view tiles', () => {
  it('show all of the regular tile lists regular tasks only', async () => {
    const user = userEvent.setup();
    seedFull();
    renderTime();

    await showAll(user, 'Zadania na dziś');

    const list = within(
      await screen.findByRole('dialog', {
        name: 'Wtorek, 20 października · zwykłe',
      }),
    );
    expect(list.getByText('7 zadań')).toBeVisible();
    expect(list.getByText('Zwykłe 6')).toBeVisible();
    expect(list.queryByText('Cykliczne 6')).not.toBeInTheDocument();
  });

  it('show all of the recurring tile lists recurring tasks only', async () => {
    const user = userEvent.setup();
    seedFull();
    renderTime();

    await showAll(user, 'Zadania cykliczne');

    const list = within(
      await screen.findByRole('dialog', {
        name: 'Wtorek, 20 października · cykliczne',
      }),
    );
    expect(list.getByText('7 zadań')).toBeVisible();
    expect(list.getByText('Cykliczne 6')).toBeVisible();
    expect(list.queryByText('Zwykłe 6')).not.toBeInTheDocument();
  });

  it('the list of one tile still says that filters narrow it', async () => {
    seedFull();
    renderTime('day', TODAY, `&q=6&modal=period:${TODAY}_${TODAY}_recurring`);

    const list = within(await screen.findByRole('dialog'));
    expect(list.getByRole('note')).toHaveTextContent('Listę zawężają filtry');
    expect(list.getByText('1 zadanie z 7')).toBeVisible();
    expect(list.getByText('Cykliczne 6')).toBeVisible();
    expect(list.queryByText('Zwykłe 6')).not.toBeInTheDocument();
  });

  it('keeps the recurring tile, with a way to add, when none is planned', async () => {
    const user = userEvent.setup();
    backend.seed([task({ title: 'Raport' })]);
    renderTime();

    await screen.findByRole('region', { name: 'Zadania cykliczne' });
    expect(
      tile('Zadania cykliczne').getByRole('heading', {
        name: 'Brak zadań cyklicznych',
      }),
    ).toBeVisible();

    await user.click(
      tile('Zadania cykliczne').getByRole('button', {
        name: 'Dodaj cykliczne',
      }),
    );

    expect(await screen.findByRole('dialog')).toBeVisible();
  });

  it('says the filters emptied a tile and brings its tasks back', async () => {
    const user = userEvent.setup();
    backend.seed([
      task({ title: 'Raport' }),
      task({ ...recurring, id: 'c-1', title: 'Siłownia' }),
    ]);
    renderTime('day', TODAY, '&q=Raport');

    await screen.findByRole('region', { name: 'Zadania cykliczne' });
    expect(
      tile('Zadania cykliczne').getByText('Filtry ukrywają: 1 zadanie.'),
    ).toBeVisible();

    await user.click(
      tile('Zadania cykliczne').getByRole('button', {
        name: 'Wyczyść filtry',
      }),
    );

    expect(
      await tile('Zadania cykliczne').findByText('Siłownia'),
    ).toBeVisible();
  });
});
