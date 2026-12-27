import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { backlogTask, setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const icon = () =>
  screen.findByRole('button', { name: 'Zakończ: Raport miesięczny' });

const hold = (target: HTMLElement, ms: number) => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fireEvent.pointerDown(target, { button: 0 });
  act(() => {
    vi.advanceTimersByTime(ms);
  });
  fireEvent.pointerUp(target);
  fireEvent.click(target, { detail: 1 });
  act(() => {
    vi.advanceTimersByTime(2000);
  });
  vi.useRealTimers();
};

describe('finishing a task from its row icon', () => {
  it('finishes the task when the icon is held for 1.5 seconds', async () => {
    backend.seed([task({ inProgress: true })]);
    renderTime();

    hold(await icon(), 1600);

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({
      done: true,
      inProgress: false,
    });
    expect(
      screen.getByRole('button', {
        name: 'Zadanie zrobione: Raport miesięczny',
      }),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps the task as it is when the icon is released early', async () => {
    backend.seed([task()]);
    renderTime();

    hold(await icon(), 1400);

    expect(backend.writes()).toHaveLength(0);
    expect(await icon()).toBeInTheDocument();
  });

  it('finishes the task when Enter is held on the icon', async () => {
    backend.seed([task()]);
    renderTime();
    const target = await icon();

    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.keyDown(target, { key: 'Enter' });
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    fireEvent.keyUp(target, { key: 'Enter' });
    vi.useRealTimers();

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({ done: true });
  });

  it('puts a held backlog task on today as done', async () => {
    const user = userEvent.setup();
    backend.seedBacklog([
      backlogTask({ id: 'b-1', title: 'Raport miesięczny' }),
    ]);
    renderTime();
    await user.click(await screen.findByRole('button', { name: /^Backlog/ }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Backlog' }),
    );

    hold(
      await dialog.findByRole('button', {
        name: 'Zakończ: Raport miesięczny',
      }),
      1600,
    );

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({
      day: TODAY,
      done: true,
    });
    expect(await dialog.findByText('Backlog jest pusty')).toBeInTheDocument();
  });
});
