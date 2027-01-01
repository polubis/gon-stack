import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  expense,
  open,
  openPicker,
  prev,
  TODAY,
  valueButton,
} from './period-control-page';

describe('finance period swipe', () => {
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

    // Section tabs, then the period control, then the panel holding the deck.
    const [, filters] = Array.from(main.children) as HTMLElement[];
    const data = screen.getByRole('tabpanel').firstElementChild as HTMLElement;
    expect(data!.style.transform).toBe('translateX(-20px)');
    expect(filters!.style.transform).toBe('');
  });

  it('snaps back after a drag towards the future', async () => {
    await open();
    const main = screen.getByRole('main');
    const data = screen.getByRole('tabpanel').firstElementChild as HTMLElement;
    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 200, clientY: 200 }] });

    fireEvent.touchEnd(main, {
      changedTouches: [{ clientX: 200, clientY: 200 }],
    });

    expect(data!.style.transform).toBe('');
    expect(valueButton()).toHaveTextContent('październik 2026');
  });
});
