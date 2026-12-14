import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const recurring = { recurringId: 'r-1', occurrenceDate: TODAY };

/** Enough tasks of both kinds for the day card to fold. */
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

const card = async () =>
  within(await screen.findByRole('region', { name: 'Zadania na dziś' }));

const rowOf = (scope: ReturnType<typeof within>, title: string) =>
  within(
    scope
      .getByRole('button', { name: `Szczegóły zadania: ${title}` })
      .closest('li')!,
  );

describe('day view card', () => {
  it('holds regular and recurring tasks, each marked with its kind', async () => {
    backend.seed([
      task({ id: 't-1', title: 'Raport' }),
      task({ ...recurring, id: 'c-1', title: 'Siłownia' }),
    ]);
    renderTime();

    const day = await card();
    await day.findByText('Raport');

    expect(rowOf(day, 'Raport').getByText('Zwykłe')).toBeVisible();
    expect(rowOf(day, 'Raport').queryByText('Cykliczne')).toBeNull();
    expect(rowOf(day, 'Siłownia').getByText('Cykliczne')).toBeVisible();
    expect(rowOf(day, 'Siłownia').queryByText('Zwykłe')).toBeNull();
    expect(
      screen.queryByRole('region', { name: 'Zadania cykliczne' }),
    ).toBeNull();
  });

  it('show all lists every task of the day, marked the same way', async () => {
    const user = userEvent.setup();
    seedFull();
    renderTime();

    await user.click(
      await (await card()).findByRole('button', { name: 'Pokaż wszystkie' }),
    );

    const list = within(
      await screen.findByRole('dialog', { name: 'Wtorek, 20 października' }),
    );
    expect(list.getByText('14 zadań')).toBeVisible();
    expect(rowOf(list, 'Zwykłe 6').getByText('Zwykłe')).toBeVisible();
    expect(rowOf(list, 'Cykliczne 6').getByText('Cykliczne')).toBeVisible();
  });

  it('a saved link to the old recurring list shows the whole day', async () => {
    seedFull();
    renderTime('day', TODAY, `&modal=period:${TODAY}_${TODAY}_recurring`);

    const list = within(await screen.findByRole('dialog'));

    expect(await list.findByText('14 zadań')).toBeVisible();
    expect(list.getByText('Zwykłe 6')).toBeVisible();
    expect(list.getByText('Cykliczne 6')).toBeVisible();
  });

  it('an empty day keeps the card, with a way to add a task', async () => {
    const user = userEvent.setup();
    renderTime();

    const day = await card();
    expect(
      await day.findByRole('heading', { name: 'Brak zadań' }),
    ).toBeVisible();

    await user.click(day.getByRole('button', { name: 'Dodaj zadanie' }));

    expect(await screen.findByRole('dialog')).toBeVisible();
  });

  it('says the filters emptied the day and brings its tasks back', async () => {
    const user = userEvent.setup();
    backend.seed([task({ title: 'Raport' })]);
    renderTime('day', TODAY, '&q=nic');

    const day = await card();
    expect(
      await day.findByRole('heading', { name: /^Brak wyników: / }),
    ).toBeVisible();

    await user.click(day.getByRole('button', { name: 'Wyczyść filtry' }));

    expect(await (await card()).findByText('Raport')).toBeVisible();
  });
});
