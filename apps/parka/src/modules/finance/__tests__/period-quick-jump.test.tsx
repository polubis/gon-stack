import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  asked,
  kind,
  kindButton,
  open,
  openPicker,
  prev,
  TODAY,
  valueButton,
} from './period-control-page';

describe('finance period quick jump', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(TODAY) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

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
