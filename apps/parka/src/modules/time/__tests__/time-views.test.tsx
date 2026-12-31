import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { task, setupTimeBackend } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const row = (title: string) =>
  screen.findByRole('button', { name: `Szczegóły zadania: ${title}` });

const queryParams = (url: string) => new URL(url).searchParams;

describe('time views', () => {
  it('week lists each day with its tasks', async () => {
    backend.seed([
      task(),
      task({ id: 't-2', title: 'Siłownia', day: '2026-10-22', at: '18:00' }),
    ]);
    renderTime('week');

    expect((await screen.findAllByText('Siłownia')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Raport miesięczny').length).toBeGreaterThan(0);
  });

  it('month counts tasks per day', async () => {
    backend.seed([task(), task({ id: 't-2', title: 'Drugie' })]);
    renderTime('month');

    expect(
      await screen.findByLabelText('wtorek, 20 października, 2 zadania'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('środa, 21 października, brak zadań'),
    ).toBeInTheDocument();
  });

  it('year counts tasks per month', async () => {
    backend.seed([task(), task({ id: 't-2', day: '2026-03-02' })]);
    renderTime('year');

    const october = (
      await screen.findByRole('heading', { name: /^Październik/ })
    ).parentElement!;
    expect(within(october).getByText('1 zadanie')).toBeVisible();
    const march = screen.getByRole('heading', {
      name: /^Marzec/,
    }).parentElement!;
    expect(within(march).getByText('1 zadanie')).toBeVisible();
  });

  it('year months are headings that hold their button', async () => {
    backend.seed([task()]);
    renderTime('year');

    const heading = await screen.findByRole('heading', {
      name: 'Październik 1 zadanie',
    });

    expect(
      within(heading).getByRole('button', { name: 'Październik 1 zadanie' }),
    ).toBeVisible();
  });
});

describe('time reloading', () => {
  it('moves to the next period at once, without a request or loading bar', async () => {
    const user = userEvent.setup();
    backend.seed([
      task(),
      task({ id: 't-2', title: 'Jutro', day: '2026-10-21' }),
    ]);
    renderTime();
    await row('Raport miesięczny');

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));

    expect(await row('Jutro')).toBeVisible();
    expect(screen.queryByText('Ładowanie danych')).toBeNull();
    expect(backend.reads()).toHaveLength(1);
  });

  it('reads again only past the horizon of recurring rules', async () => {
    const user = userEvent.setup();
    renderTime('month', '2026-12-01');
    await screen.findByRole('heading', { name: 'Brak zadań' });
    expect(backend.reads()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Poprzedni okres' }));
    await screen.findByRole('heading', { name: 'Brak zadań' });
    expect(backend.reads()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));
    await user.click(screen.getByRole('button', { name: 'Następny okres' }));

    await waitFor(() => expect(backend.reads()).toHaveLength(2));
    expect(queryParams(backend.reads()[1]!.url).get('to')).toBe('2027-12-31');
  });

  it('keeps the shown view when switching the date back and forth', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await row('Raport miesięczny');

    await user.click(screen.getByRole('button', { name: 'Poprzedni okres' }));
    expect(
      await screen.findByRole('heading', { name: 'Brak zadań' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));
    expect(await row('Raport miesięczny')).toBeVisible();
    expect(backend.reads()).toHaveLength(1);
  });

  it('drops the modal of a task that does not exist', async () => {
    renderTime('day', TODAY, '&modal=task-edit:gone');
    await screen.findByRole('heading', { name: 'Brak zadań' });

    await waitFor(() => expect(window.location.search).not.toContain('modal'));
  });
});

describe('time add on list item', () => {
  it('names each day in the form that follows "na"', async () => {
    backend.seed([task({ day: '2026-10-21' })]);
    renderTime('week');
    await screen.findAllByRole('button', {
      name: 'Szczegóły zadania: Raport miesięczny',
    });

    for (const day of [
      'poniedziałek, 19 października',
      'środę, 21 października',
      'sobotę, 24 października',
      'niedzielę, 25 października',
    ])
      expect(
        screen.getAllByRole('button', { name: `Dodaj zadanie na ${day}` })[0],
      ).toBeInTheDocument();
  });

  it('opens the form with the day of the item and whole day checked', async () => {
    const user = userEvent.setup();
    backend.seed([task({ day: '2026-10-21' })]);
    renderTime('week');
    await screen.findAllByRole('button', {
      name: 'Szczegóły zadania: Raport miesięczny',
    });

    await user.click(
      screen.getAllByRole('button', {
        name: /Dodaj zadanie na .*22 października/,
      })[0]!,
    );

    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByLabelText('Dzień')).toHaveValue('2026-10-22');
    expect(dialog.getByRole('switch', { name: 'Cały dzień' })).toBeChecked();
  });
});
