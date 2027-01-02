import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  asked,
  closeFilters,
  kind,
  kindButton,
  next,
  open,
  prev,
  TODAY,
  valueButton,
} from './period-control-page';

describe('finance period navigation', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(TODAY) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens the previous month without asking for it again', async () => {
    const calls = await open();
    const before = asked(calls).length;

    await userEvent.click(prev());

    await waitFor(() =>
      expect(valueButton()).toHaveTextContent('wrzesień 2026'),
    );
    expect(asked(calls)).toHaveLength(before);
  });

  it('opens on the current month and cannot go forward', async () => {
    await open();

    expect(valueButton()).toHaveTextContent('październik 2026');
    expect(kindButton().getAttribute('aria-label')).toBe('Zakres: Miesiąc');
    expect(next().disabled).toBe(true);
  });

  it('goes back a month without asking for it', async () => {
    const calls = await open();
    const before = asked(calls).length;

    await userEvent.click(prev());

    expect(valueButton()).toHaveTextContent('wrzesień 2026');
    expect(next().disabled).toBe(false);
    expect(asked(calls)).toHaveLength(before);
  });

  it('goes forward again and stops at the present', async () => {
    await open();
    await userEvent.click(prev());

    await userEvent.click(next());

    expect(valueButton()).toHaveTextContent('październik 2026');
    expect(next().disabled).toBe(true);
  });

  it('does not ask for a future period when forward is blocked', async () => {
    const calls = await open();
    const before = asked(calls).length;

    await userEvent.click(next());

    expect(asked(calls)).toHaveLength(before);
    expect(valueButton()).toHaveTextContent('październik 2026');
  });

  it('shows the current week, Monday to Sunday', async () => {
    const calls = await open();
    const before = asked(calls).length;

    await kind('Tydzień');

    expect(valueButton()).toHaveTextContent('pon. 5 – niedz. 11 paź 2026');
    expect(screen.getByText('Wydatki w tym tygodniu')).toBeTruthy();
    expect(asked(calls)).toHaveLength(before);
  });

  it('steps by week', async () => {
    await open();
    await kind('Tydzień');

    await userEvent.click(prev());

    expect(valueButton()).toHaveTextContent(
      /^pon. 28 wrz – niedz. 4 paź 2026$/,
    );
    expect(next().disabled).toBe(false);
  });

  it('shows a single day', async () => {
    await open();

    await kind('Dzień');

    expect(valueButton()).toHaveTextContent('sob. 10 paź 2026');
    expect(next().disabled).toBe(true);
  });

  it('steps by day', async () => {
    await open();
    await kind('Dzień');

    await userEvent.click(prev());

    expect(valueButton()).toHaveTextContent('pt. 9 paź 2026');
  });

  it('returns to the present with Dziś', async () => {
    await open();
    await userEvent.click(prev());
    await waitFor(() =>
      expect(valueButton()).toHaveTextContent('wrzesień 2026'),
    );

    await userEvent.click(kindButton());
    await userEvent.click(screen.getByRole('button', { name: 'Dziś' }));

    expect(valueButton()).toHaveTextContent('październik 2026');
    expect(next().disabled).toBe(true);
  });

  it('shows the current year', async () => {
    await open();

    await kind('Rok');

    expect(valueButton()).toHaveTextContent('2026');
    expect(next().disabled).toBe(true);
  });

  it('steps back to last year without asking for it', async () => {
    const calls = await open();
    await kind('Rok');
    const before = asked(calls).length;

    await userEvent.click(prev());

    expect(valueButton()).toHaveTextContent('2025');
    expect(asked(calls)).toHaveLength(before);
  });

  it('steps forward again to this year', async () => {
    await open();
    await kind('Rok');
    await userEvent.click(prev());

    await userEvent.click(next());

    expect(valueButton()).toHaveTextContent('2026');
    expect(next().disabled).toBe(true);
  });

  it('lists only the expenses of the selected day', async () => {
    await open();

    await kind('Dzień');

    await closeFilters();
    expect(
      screen.getByRole('button', { name: /^Sklep Dzisiejszy/ }),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: /Zeszłotygodniowy/ }),
    ).toBeNull();
  });

  it('says there are no expenses in a month without any', async () => {
    await open();
    await kind('Miesiąc');

    await userEvent.click(prev());

    await closeFilters();
    expect(
      screen.queryByRole('button', { name: /^Sklep Dzisiejszy/ }),
    ).toBeNull();
    expect(
      within(screen.getByRole('region', { name: 'Wydatki' })).getByText(
        'Brak wydatków w tym okresie.',
      ),
    ).toBeTruthy();
  });

  it('lists the expenses of last year', async () => {
    await open();
    await kind('Rok');

    await userEvent.click(prev());

    await closeFilters();
    expect(
      screen.getByRole('button', { name: /^(?!Więcej).*Zeszłoroczny/ }),
    ).toBeTruthy();
  });

  it('works from the keyboard', async () => {
    await open();
    prev().focus();

    await userEvent.keyboard('{Enter}');

    expect(valueButton()).toHaveTextContent('wrzesień 2026');
    expect(document.activeElement).toBe(prev());
  });

  it('keeps the period in the address', async () => {
    await open();

    await kind('Tydzień');
    expect(window.location.search).toBe(
      '?range=week&from=2026-10-05&modal=filters',
    );

    await kind('Miesiąc');
    expect(window.location.search).toBe('?month=2026-10&modal=filters');
  });

  it('restores a period from the address', async () => {
    await open('?range=year&from=2025-01-01');

    expect(valueButton()).toHaveTextContent('2025');
  });

  it('snaps a future period from the address back to the present', async () => {
    const calls = await open('?month=2030-01');

    expect(valueButton()).toHaveTextContent('październik 2026');
    expect(asked(calls).every((url) => !url.includes('2030'))).toBe(true);
  });

  it('keeps the data visible and loads nothing when the period moves', async () => {
    await open();

    await userEvent.click(prev());
    await userEvent.click(prev());

    expect(screen.getByText('Wydatki w tym miesiącu')).toBeTruthy();
    expect(screen.queryByText('Ładowanie danych')).toBeNull();
  });
});
