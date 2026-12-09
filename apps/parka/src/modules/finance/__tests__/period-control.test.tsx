import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { pickOption } from '@/__tests__/pick-option';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Main } from '../presentation/main';
import { answerApi, readBody, startBackend } from './finance-backend';

const TODAY = '2026-10-10T12:00:00Z';

const expense = (id: string, merchant: string, date: string) => ({
  id,
  merchant,
  date,
  amount: 12,
  categoryId: 'c-1',
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
});

const server = startBackend();

const stubApi = (more: ReturnType<typeof expense>[] = []) =>
  answerApi(server, ({ url }) =>
    readBody(url, {
      categories: [
        { id: 'c-1', name: 'Jedzenie', icon: 'cart', color: 'green' },
      ],
      expenses: [
        expense('e-1', 'Sklep Dzisiejszy', '2026-10-10T10:00:00Z'),
        expense('e-2', 'Sklep Zeszłotygodniowy', '2026-10-03T10:00:00Z'),
        expense('e-3', 'Sklep Zeszłoroczny', '2025-06-03T10:00:00Z'),
        ...more,
      ],
    }),
  );

/** Reads that fetch finance data; moving between periods must add none. */
const asked = (calls: ReturnType<typeof stubApi>) =>
  calls
    .map(({ url }) => url)
    .filter((url) => !/\/api\/(avatar|notifications)/.test(url));

const next = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Następny okres' });
const prev = () => screen.getByRole('button', { name: 'Poprzedni okres' });
const kindButton = () => screen.getByRole('button', { name: /^Zakres: / });
const valueButton = () => screen.getByRole('button', { name: /^Wybierz / });
/** Opens the range list from the icon and picks a kind. */
const kind = async (name: string) => {
  await userEvent.click(kindButton());
  await userEvent.click(screen.getByRole('button', { name }));
};
/** Opens the picker of the active period and returns its content. */
const openPicker = async (name: string) => {
  await userEvent.click(valueButton());
  return screen.getByLabelText(name);
};

const open = async (search = '', more: ReturnType<typeof expense>[] = []) => {
  window.history.replaceState(null, '', `/app/${search}`);
  const calls = stubApi(more);
  render(<Main />);
  await screen.findByText('Limity');
  return calls;
};

describe('finance period control', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(TODAY) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('softly marks the period that holds today', async () => {
    await open();
    expect(valueButton()).toHaveAccessibleName(/\(dziś\)$/);

    await userEvent.click(prev());

    expect(valueButton()).not.toHaveAccessibleName(/\(dziś\)$/);
  });

  it('marks the current month in the month picker', async () => {
    await open();

    const picker = await openPicker('Wybierz miesiąc');

    expect(
      within(picker).getByRole('button', { name: /październik 2026/ }),
    ).toHaveAttribute('aria-current', 'date');
    expect(
      within(picker).getByRole('button', { name: /wrzesień 2026/ }),
    ).not.toHaveAttribute('aria-current');
  });

  it('swipes right to the previous month and left to come back', async () => {
    await open();
    const main = screen.getByRole('main');
    const swipe = (from: number, to: number) => {
      fireEvent.touchStart(main, {
        touches: [{ clientX: from, clientY: 200 }],
      });
      fireEvent.touchEnd(main, {
        changedTouches: [{ clientX: to, clientY: 205 }],
      });
    };

    swipe(500, 100);
    expect(valueButton()).toHaveTextContent('październik 2026');

    swipe(100, 500);
    await waitFor(() =>
      expect(valueButton()).toHaveTextContent('wrzesień 2026'),
    );

    swipe(500, 100);
    await waitFor(() =>
      expect(valueButton()).toHaveTextContent('październik 2026'),
    );
  });

  it('keeps the month when the drag is shorter than a third of the width', async () => {
    await open();
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 100, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 400, clientY: 200 }] });
    fireEvent.touchEnd(main, {
      changedTouches: [{ clientX: 400, clientY: 200 }],
    });

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(valueButton()).toHaveTextContent('październik 2026');
  });

  it('shows a placeholder of the previous month while dragging right', async () => {
    await open();
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 100, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 300, clientY: 200 }] });

    expect(main.querySelectorAll('[inert]')).toHaveLength(1);
  });

  it('shows the real expenses of the previous month while dragging right', async () => {
    await open('', [
      expense('e-4', 'Sklep Wrześniowy', '2026-09-15T10:00:00Z'),
    ]);
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 100, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 300, clientY: 200 }] });

    const neighbour = main.querySelector<HTMLElement>('[inert]')!;
    expect(within(neighbour).getByText('Sklep Wrześniowy')).toBeInTheDocument();
    expect(within(neighbour).queryByText('Sklep Dzisiejszy')).toBeNull();
    expect(neighbour.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('shows after the swipe the same expenses it showed while dragging', async () => {
    await open('', [
      expense('e-4', 'Sklep Wrześniowy', '2026-09-15T10:00:00Z'),
    ]);
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 100, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 300, clientY: 200 }] });
    expect(
      within(main.querySelector<HTMLElement>('[inert]')!).getByText(
        'Sklep Wrześniowy',
      ),
    ).toBeInTheDocument();
    fireEvent.touchEnd(main, {
      changedTouches: [{ clientX: 460, clientY: 205 }],
    });

    await waitFor(() =>
      expect(valueButton()).toHaveTextContent('wrzesień 2026'),
    );
    expect(await screen.findByText('Sklep Wrześniowy')).toBeInTheDocument();
    expect(screen.queryByText('Sklep Dzisiejszy')).toBeNull();
  });

  it('ignores swipes on a device with a mouse', async () => {
    vi.stubGlobal(
      'matchMedia',
      (query: string) =>
        ({
          matches: false,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    await open();
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 100, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchEnd(main, {
      changedTouches: [{ clientX: 300, clientY: 205 }],
    });

    expect(main.style.transform).toBe('');
    expect(valueButton()).toHaveTextContent('październik 2026');
    vi.unstubAllGlobals();
  });

  it('resists a drag towards the future', async () => {
    await open();
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 200, clientY: 200 }] });

    const [filters, data] = Array.from(main.children) as HTMLElement[];
    expect(data!.style.transform).toBe('translateX(-20px)');
    expect(filters!.style.transform).toBe('');
  });

  it('snaps back after a drag towards the future', async () => {
    await open();
    const main = screen.getByRole('main');
    const [, data] = Array.from(main.children) as HTMLElement[];
    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 200, clientY: 200 }] });

    fireEvent.touchEnd(main, {
      changedTouches: [{ clientX: 200, clientY: 200 }],
    });

    expect(data!.style.transform).toBe('');
    expect(valueButton()).toHaveTextContent('październik 2026');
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
    expect(window.location.search).toBe('?range=week&from=2026-10-05');

    await kind('Miesiąc');
    expect(window.location.search).toBe('?month=2026-10');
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

  describe('quick jump', () => {
    const optionNames = (list: HTMLElement) =>
      within(list)
        .getAllByRole('button')
        .map((b) => b.textContent);

    it('lists months up to the present only', async () => {
      await open();

      const list = await openPicker('Wybierz miesiąc');

      const names = optionNames(list);
      expect(names[0]).toBe('październik 2026');
      expect(names).not.toContain('Listopad 2026');
    });

    it('jumps to a chosen month from the list', async () => {
      const calls = await open();
      const before = asked(calls).length;
      const list = await openPicker('Wybierz miesiąc');

      await userEvent.click(
        within(list).getByRole('button', { name: 'marzec 2026' }),
      );

      expect(valueButton()).toHaveTextContent('marzec 2026');
      expect(screen.queryByLabelText('Wybierz miesiąc')).toBeNull();
      expect(asked(calls)).toHaveLength(before);
    });

    it('opens the picker of the chosen range', async () => {
      await open();
      await kind('Tydzień');

      const list = await openPicker('Wybierz tydzień');

      expect(optionNames(list)[0]).toBe('pon. 5 – niedz. 11 paź 2026');
    });

    it('limits the day picker to the present', async () => {
      await open();
      await kind('Dzień');

      const input = (await openPicker('Wybierz dzień')) as HTMLInputElement;

      expect(input.type).toBe('date');
      expect(input.max).toBe('2026-10-10');
    });

    it('jumps to a chosen day', async () => {
      await open();
      await kind('Dzień');
      const input = (await openPicker('Wybierz dzień')) as HTMLInputElement;

      fireEvent.change(input, { target: { value: '2026-02-14' } });

      await waitFor(() =>
        expect(valueButton()).toHaveTextContent('sob. 14 lut 2026'),
      );
    });

    it('jumps to a chosen week', async () => {
      await open();
      await kind('Tydzień');
      const list = await openPicker('Wybierz tydzień');

      await userEvent.click(
        within(list).getByRole('button', {
          name: 'pon. 2 – niedz. 8 mar 2026',
        }),
      );

      expect(valueButton()).toHaveTextContent('pon. 2 – niedz. 8 mar 2026');
    });

    it('lists years up to the present only', async () => {
      await open();
      await kind('Rok');

      const list = await openPicker('Wybierz rok');

      const years = optionNames(list);
      expect(years[0]).toBe('2026');
      expect(years).not.toContain('2027');
    });

    it('jumps to a chosen year from the list', async () => {
      await open();
      await kind('Rok');
      const list = await openPicker('Wybierz rok');

      await userEvent.click(within(list).getByRole('button', { name: '2022' }));

      expect(valueButton()).toHaveTextContent('2022');
    });

    it('reaches the picker from the keyboard', async () => {
      await open();
      prev().focus();

      // Next is disabled at the present, so the period follows right away.
      await userEvent.tab();

      expect(document.activeElement).toBe(valueButton());
    });

    it('reaches the kind list from the keyboard', async () => {
      await open();
      prev().focus();

      await userEvent.tab();
      await userEvent.tab();

      expect(document.activeElement).toBe(kindButton());
    });

    it('opens the kind list with Enter', async () => {
      await open();
      kindButton().focus();

      await userEvent.keyboard('{Enter}');

      expect(screen.getByRole('button', { name: 'Rok' })).toBeTruthy();
    });
  });

  describe('own range', () => {
    const dialog = () => screen.getByRole('dialog', { name: 'Własny zakres' });
    const day = (name: string) =>
      within(dialog()).getByRole('button', { name });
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

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(valueButton()).toHaveTextContent('wt. 1 – śr. 30 wrz 2026');
      expect(asked(calls)).toHaveLength(before);
      expect(window.location.search).toContain(
        'range=custom&from=2026-09-01&to=2026-09-30',
      );
    });

    it('reopens the modal from the period label', async () => {
      await open();
      await kind('Własny');
      await apply(1, 'wtorek, 1 września 2026', 'środa, 30 września 2026');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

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
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

      await userEvent.click(prev());

      expect(valueButton()).toHaveTextContent('niedz. 2 – pon. 31 sie 2026');
    });

    it('steps forward by its own length', async () => {
      await open();
      await kind('Własny');
      await apply(1, 'wtorek, 1 września 2026', 'środa, 30 września 2026');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await userEvent.click(prev());

      await userEvent.click(next());

      expect(valueButton()).toHaveTextContent('wt. 1 – śr. 30 wrz 2026');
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

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(valueButton()).toHaveTextContent('wt. 3 – pon. 9 cze 2025');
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

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(valueButton()).toHaveTextContent('niedz. 4 – sob. 10 paź 2026');
    });

    it('restores the range from the address', async () => {
      await open('?range=custom&from=2026-08-10&to=2026-08-20');

      expect(valueButton()).toHaveTextContent('pon. 10 – czw. 20 sie 2026');
    });

    it('cuts the end of a range at the present', async () => {
      await open('?range=custom&from=2026-10-01&to=2027-01-01');

      expect(valueButton()).toHaveTextContent('czw. 1 – sob. 10 paź 2026');
    });
  });

  describe('limit scaled to the period', () => {
    const openWithLimit = async () => {
      window.history.replaceState(null, '', '/app/');
      answerApi(server, ({ url }) => {
        return readBody(url, {
          expenses: [
            {
              ...expense('e-limit', 'Sklep Limitowy', '2026-10-10T12:00:00Z'),
              amount: 10,
            },
          ],
          limits: [
            {
              id: 'l-0',
              scope: 'total',
              amount: 3100,
              alertAt: 80,
            },
          ],
        });
      });
      render(<Main />);
      await screen.findByText('Limity');
    };
    const stat = (label: string) =>
      screen.getByText(label).parentElement?.textContent ?? '';

    it('shows the whole monthly limit for a month', async () => {
      await openWithLimit();

      expect(stat('Do limitu na miesiąc')).toMatch(/3.?090,00/);
    });

    it('shows a seventh-of-a-month share for a week', async () => {
      await openWithLimit();

      await kind('Tydzień');

      expect(stat('Do limitu na tydzień')).toMatch(/690,00/);
    });

    it('shows one day of the limit for a day', async () => {
      await openWithLimit();

      await kind('Dzień');

      expect(stat('Do limitu na dzień')).toMatch(/90,00/);
    });

    it('shows twelve months of the limit for a year', async () => {
      await openWithLimit();

      await kind('Rok');

      expect(stat('Do limitu na rok')).toMatch(/37.190,00/);
    });

    it('labels the limits card with what the limit covers', async () => {
      await openWithLimit();

      await kind('Tydzień');

      const card = screen.getByRole('region', { name: 'Limity' });
      expect(within(card).getByText(/Limit na tydzień/)).toBeTruthy();
    });
  });
});
