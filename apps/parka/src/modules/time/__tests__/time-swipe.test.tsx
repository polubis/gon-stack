import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime } from './render-time';
import { task, setupTimeBackend } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const row = (title: string) =>
  screen.findByRole('button', { name: `Szczegóły zadania: ${title}` });

describe('time swipe', () => {
  const swipe = (target: HTMLElement, from: number, to: number) => {
    fireEvent.touchStart(target, {
      touches: [{ clientX: from, clientY: 200 }],
    });
    fireEvent.touchEnd(target, {
      changedTouches: [{ clientX: to, clientY: 205 }],
    });
  };

  it('swipes left to the next day and right back', async () => {
    backend.seed([
      task(),
      task({ id: 't-2', title: 'Jutro', day: '2026-10-21' }),
    ]);
    renderTime();
    await row('Raport miesięczny');
    const main = screen.getByRole('main');

    swipe(main, 500, 100);
    expect(await row('Jutro')).toBeVisible();
    expect(window.location.search).toContain('date=2026-10-21');

    swipe(main, 100, 500);
    expect(await row('Raport miesięczny')).toBeVisible();
    expect(window.location.search).toContain('date=2026-10-20');
  });

  it('moves the content with the finger', async () => {
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 250, clientY: 202 }] });

    const [filters, data] = Array.from(main.children) as HTMLElement[];
    expect(data!.style.transform).toBe('translateX(-50px)');
    expect(filters!.style.transform).toBe('');
  });

  it('shows the real tasks of the next day while dragging left', async () => {
    backend.seed([
      task(),
      task({ id: 't-2', title: 'Jutro', day: '2026-10-21' }),
    ]);
    renderTime();
    await row('Raport miesięczny');
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 200, clientY: 100 }] });

    const neighbour = main.querySelector<HTMLElement>('[inert]')!;
    expect(within(neighbour).getByText('Jutro')).toBeInTheDocument();
    expect(within(neighbour).queryByText('Raport miesięczny')).toBeNull();
  });

  it('shows the real tasks of the previous week while dragging right', async () => {
    backend.seed([
      task({ id: 't-2', title: 'Zeszły tydzień', day: '2026-10-14' }),
    ]);
    renderTime('week');
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 300, clientY: 100 }] });

    const neighbour = main.querySelector<HTMLElement>('[inert]')!;
    expect(
      within(neighbour).getAllByText('Zeszły tydzień')[0],
    ).toBeInTheDocument();
  });

  it('keeps a skeleton for a period past the read horizon', async () => {
    backend.seed([]);
    renderTime('day', '2026-12-31');
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');

    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 200, clientY: 100 }] });

    const neighbour = main.querySelector<HTMLElement>('[inert]')!;
    expect(
      within(neighbour).queryByRole('heading', {
        name: 'Brak zadań',
        hidden: true,
      }),
    ).toBeNull();
    expect(neighbour.children.length).toBeGreaterThan(0);
  });

  it('snaps back on a short swipe', async () => {
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');
    const [, data] = Array.from(main.children) as HTMLElement[];
    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: 250, clientY: 202 }] });

    fireEvent.touchEnd(main, {
      changedTouches: [{ clientX: 250, clientY: 202 }],
    });

    expect(data!.style.transform).toBe('');
    expect(window.location.search).toContain('date=2026-10-20');
  });

  it('ignores a swipe under a third of the width or a mostly vertical one', async () => {
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });
    const main = screen.getByRole('main');

    swipe(main, 300, 100);
    fireEvent.touchStart(main, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(main, {
      changedTouches: [{ clientX: 150, clientY: 400 }],
    });

    expect(window.location.search).toContain('date=2026-10-20');
  });

  it('opens a neighbouring day without asking for it again', async () => {
    const user = userEvent.setup();
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });

    await user.click(screen.getByRole('button', { name: 'Następny okres' }));

    await screen.findByText(/21 października 2026/);
    expect(backend.reads()).toHaveLength(1);
  });
});
