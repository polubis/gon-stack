import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const seed = () =>
  backend.seed([
    task({ id: 't-1', title: 'Raport', day: '2026-03-02', categoryId: 'work' }),
    task({ id: 't-2', title: 'Pranie', day: '2026-03-09', categoryId: 'home' }),
    task({ id: 't-3', title: 'Inny miesiąc', day: '2026-04-01' }),
    task({
      id: 't-4',
      title: 'Dentysta',
      day: '2026-04-10',
      categoryId: 'health',
    }),
  ]);

const dialog = () => screen.findByRole('dialog', { name: 'Marzec 2026' });

describe('period list', () => {
  it('opens the tasks of a month from the year view, grouped per day', async () => {
    const user = userEvent.setup();
    seed();
    renderTime('year');

    const month = await screen.findByRole('button', { name: /^Marzec \d/ });
    expect(month).toHaveAccessibleName('Marzec 2 zadania');
    await user.click(month);

    const list = within(await dialog());
    expect(
      list.getAllByRole('region').map((day) => day.getAttribute('aria-label')),
    ).toEqual(['poniedziałek, 2 marca', 'poniedziałek, 9 marca']);
    expect(list.getByText('Raport')).toBeVisible();
    expect(list.getByText('Pranie')).toBeVisible();
    expect(list.queryByText('Inny miesiąc')).not.toBeInTheDocument();
  });

  it('keeps the list in the URL so a reload restores it', async () => {
    const user = userEvent.setup();
    seed();
    renderTime('year');

    await user.click(await screen.findByRole('button', { name: /^Marzec \d/ }));
    await dialog();

    expect(new URLSearchParams(window.location.search).getAll('modal')).toEqual(
      ['period:2026-03-01_2026-03-31'],
    );
  });

  it('opens the tasks of a day from the month view', async () => {
    const user = userEvent.setup();
    seed();
    renderTime('month', '2026-03-05');

    await user.click(
      await screen.findByRole('button', {
        name: /^poniedziałek, 2 marca: pokaż/,
      }),
    );

    const list = within(
      await screen.findByRole('dialog', { name: 'Poniedziałek, 2 marca' }),
    );
    expect(list.getByText('Raport')).toBeVisible();
    expect(list.queryByText('Pranie')).not.toBeInTheDocument();
  });

  it('names a day of the month view after the titles it shows', async () => {
    seed();
    renderTime('month', '2026-03-05');

    expect(
      await screen.findByRole('button', {
        name: /^poniedziałek, 2 marca: pokaż/,
      }),
    ).toHaveAccessibleName('poniedziałek, 2 marca: pokaż 1 zadanie Raport');
  });

  it('says on top that the filters narrow the list and resets them', async () => {
    const user = userEvent.setup();
    seed();
    renderTime('year', '2026-03-05', '&cat=work');

    await user.click(await screen.findByRole('button', { name: /^Marzec \d/ }));

    const list = within(await dialog());
    expect(list.getByRole('note')).toHaveTextContent(
      'Listę zawężają filtry: Praca',
    );
    expect(list.queryByText('Pranie')).not.toBeInTheDocument();

    await user.click(list.getByRole('button', { name: 'Resetuj filtry' }));

    expect(await list.findByText('Pranie')).toBeVisible();
    expect(list.queryByRole('note')).not.toBeInTheDocument();
  });

  it('names the filters when none of the tasks matches', async () => {
    const user = userEvent.setup();
    seed();
    renderTime('year', '2026-03-05', '&cat=health');

    await user.click(await screen.findByRole('button', { name: /^Marzec \d/ }));

    expect(
      await within(await dialog()).findByText('Brak wyników: Zdrowie'),
    ).toBeVisible();
  });
});
