import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { pickOption } from '@/__tests__/pick-option';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  asked,
  kind,
  next,
  open,
  prev,
  TODAY,
  valueButton,
} from './period-control-page';

describe('finance own period range', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(TODAY) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const dialog = () => screen.getByRole('dialog', { name: 'Własny zakres' });
  const day = (name: string) => within(dialog()).getByRole('button', { name });
  const applyButton = () =>
    within(dialog()).getByRole<HTMLButtonElement>('button', {
      name: 'Zastosuj',
    });
  /** Picks days in the calendar, going back `months` months first. */
  const choose = async (months: number, from: string, to: string) => {
    for (let i = 0; i < months; i++)
      await userEvent.click(
        within(dialog()).getByRole('button', { name: 'Poprzedni miesiąc' }),
      );
    await userEvent.click(day(from));
    await userEvent.click(day(to));
  };
  const apply = async (months: number, from: string, to: string) => {
    await choose(months, from, to);
    await userEvent.click(applyButton());
  };

  it('opens a modal with a calendar as soon as own range is chosen', async () => {
    await open();

    await kind('Własny');

    expect(dialog()).toBeTruthy();
    expect(screen.queryByLabelText('Od')).toBeNull();
    expect(window.location.search).toContain('modal=period-range');
    expect(
      day('sobota, 10 października 2026').getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('shows the chosen from-to range without asking for it', async () => {
    const calls = await open();
    const before = asked(calls).length;
    await kind('Własny');

    await apply(1, 'wtorek, 1 września 2026', 'środa, 30 września 2026');

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Własny zakres' }),
      ).toBeNull(),
    );
    expect(valueButton()).toHaveTextContent('01–30.09.26');
    expect(asked(calls)).toHaveLength(before);
    expect(window.location.search).toContain(
      'range=custom&from=2026-09-01&to=2026-09-30',
    );
  });

  it('reopens the modal from the period label', async () => {
    await open();
    await kind('Własny');
    await apply(1, 'wtorek, 1 września 2026', 'środa, 30 września 2026');
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Własny zakres' }),
      ).toBeNull(),
    );

    await userEvent.click(valueButton());

    expect(dialog()).toBeTruthy();
    expect(day('wtorek, 1 września 2026').getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('steps back by its own length', async () => {
    await open();
    await kind('Własny');
    await apply(1, 'wtorek, 1 września 2026', 'środa, 30 września 2026');
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Własny zakres' }),
      ).toBeNull(),
    );

    await userEvent.click(prev());

    expect(valueButton()).toHaveTextContent('02–31.08.26');
  });

  it('steps forward by its own length', async () => {
    await open();
    await kind('Własny');
    await apply(1, 'wtorek, 1 września 2026', 'środa, 30 września 2026');
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Własny zakres' }),
      ).toBeNull(),
    );
    await userEvent.click(prev());

    await userEvent.click(next());

    expect(valueButton()).toHaveTextContent('01–30.09.26');
  });

  it('cannot be applied with only the first day', async () => {
    await open();
    await kind('Własny');

    await userEvent.click(day('poniedziałek, 5 października 2026'));

    expect(applyButton().disabled).toBe(true);
  });

  it('can be applied once both days are picked', async () => {
    await open();
    await kind('Własny');
    await userEvent.click(day('poniedziałek, 5 października 2026'));

    await userEvent.click(day('czwartek, 8 października 2026'));

    expect(applyButton().disabled).toBe(false);
  });

  it('names weekdays and months of the chosen range', async () => {
    await open();
    await kind('Własny');

    await userEvent.click(day('poniedziałek, 5 października 2026'));
    await userEvent.click(day('czwartek, 8 października 2026'));

    expect(
      screen.getByText('poniedziałek, 5 – czwartek, 8 października 2026'),
    ).toBeTruthy();
  });

  it('starts again from an earlier second click', async () => {
    await open();
    await kind('Własny');

    await userEvent.click(day('poniedziałek, 5 października 2026'));
    await userEvent.click(day('czwartek, 1 października 2026'));

    expect(applyButton().disabled).toBe(true);
    expect(
      day('czwartek, 1 października 2026').getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      day('poniedziałek, 5 października 2026').getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it('does not offer days after today', async () => {
    await open();
    await kind('Własny');

    expect(
      day('niedziela, 11 października 2026').hasAttribute('disabled'),
    ).toBe(true);
    expect(
      within(dialog())
        .getByRole('button', { name: 'Następny miesiąc' })
        .hasAttribute('disabled'),
    ).toBe(true);
  });

  const monthTitle = () =>
    within(dialog()).getByRole('button', { name: /wybierz miesiąc i rok/ });
  const jumpTo = async (year: string, month: string) => {
    await userEvent.click(monthTitle());
    await pickOption(
      userEvent.setup(),
      within(dialog()).getByRole('combobox', { name: 'Rok' }),
      year,
    );
    await userEvent.click(
      within(dialog()).getByRole('button', { name: month }),
    );
  };

  it('jumps to a chosen month of another year in a few taps', async () => {
    await open();
    await kind('Własny');

    await jumpTo('2023', 'marzec');

    expect(monthTitle().textContent).toBe('marzec 2023');
    expect(day('środa, 1 marca 2023')).toBeTruthy();
    expect(document.activeElement).toBe(monthTitle());
  });

  it('picks days after a jump and applies them', async () => {
    await open();
    await kind('Własny');

    await jumpTo('2025', 'czerwiec');
    await userEvent.click(day('wtorek, 3 czerwca 2025'));
    await userEvent.click(day('poniedziałek, 9 czerwca 2025'));
    await userEvent.click(applyButton());

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Własny zakres' }),
      ).toBeNull(),
    );
    expect(valueButton()).toHaveTextContent('03–09.06.25');
  });

  it('does not step the year past the present', async () => {
    await open();
    await kind('Własny');

    await userEvent.click(monthTitle());

    expect(
      within(dialog()).getByRole<HTMLButtonElement>('button', {
        name: 'Następny rok',
      }).disabled,
    ).toBe(true);
  });

  it('steps the year back with the arrow', async () => {
    await open();
    await kind('Własny');
    await userEvent.click(monthTitle());

    await userEvent.click(
      within(dialog()).getByRole('button', { name: 'Poprzedni rok' }),
    );

    expect(
      within(dialog()).getByRole<HTMLButtonElement>('button', {
        name: 'Następny rok',
      }).disabled,
    ).toBe(false);
    expect(
      within(dialog()).getByRole('combobox', { name: 'Rok' }),
    ).toHaveTextContent('2025');
  });

  it('does not offer months after the present', async () => {
    await open();
    await kind('Własny');
    await userEvent.click(monthTitle());

    const grid = within(dialog());
    expect(
      grid.getByRole<HTMLButtonElement>('button', { name: 'październik' })
        .disabled,
    ).toBe(false);
    expect(
      grid.getByRole<HTMLButtonElement>('button', { name: 'listopad' })
        .disabled,
    ).toBe(true);
    expect(grid.queryByRole('option', { name: '2027' })).toBeNull();
  });

  it('opens the month grid from the keyboard', async () => {
    await open();
    await kind('Własny');
    monthTitle().focus();

    await userEvent.keyboard('{Enter}');

    expect(monthTitle().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(
      within(dialog()).getByRole('button', { name: 'październik' }),
    );
  });

  it('returns focus to the month title when the month grid closes', async () => {
    await open();
    await kind('Własny');
    monthTitle().focus();
    await userEvent.keyboard('{Enter}');

    await userEvent.keyboard('{Enter}');

    expect(monthTitle().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(monthTitle());
  });

  it('keeps the selected days while jumping around', async () => {
    await open();
    await kind('Własny');
    await userEvent.click(day('poniedziałek, 5 października 2026'));

    await jumpTo('2025', 'styczeń');
    await jumpTo('2026', 'październik');

    expect(
      day('poniedziałek, 5 października 2026').getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('closes without changing the range', async () => {
    await open();
    await kind('Własny');

    await userEvent.click(
      within(dialog()).getByRole('button', { name: 'Zamknij' }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Własny zakres' }),
      ).toBeNull(),
    );
    expect(valueButton()).toHaveTextContent('04–10.10.26');
  });

  it('restores the range from the address', async () => {
    await open('?range=custom&from=2026-08-10&to=2026-08-20');

    expect(valueButton()).toHaveTextContent('10–20.08.26');
  });

  it('cuts the end of a range at the present', async () => {
    await open('?range=custom&from=2026-10-01&to=2027-01-01');

    expect(valueButton()).toHaveTextContent('01–10.10.26');
  });
});
