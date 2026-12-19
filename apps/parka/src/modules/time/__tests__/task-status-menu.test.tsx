import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const rowButtons = async () =>
  within(
    (
      await screen.findByRole('button', {
        name: 'Szczegóły zadania: Raport miesięczny',
      })
    ).closest('li')!,
  ).getAllByRole('button');

const openStatuses = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
  );
  await user.click(
    await screen.findByRole('menuitem', {
      name: 'Zmień status: Raport miesięczny',
    }),
  );
};

describe('task status menu', () => {
  it('keeps the row free of a status button', async () => {
    backend.seed([task()]);
    renderTime();

    expect((await rowButtons()).map((b) => b.ariaLabel)).toEqual([
      'Szczegóły zadania: Raport miesięczny',
      'Więcej: Raport miesięczny',
    ]);
  });

  it('offers the steps in a popup and marks the current one', async () => {
    const user = userEvent.setup();
    backend.seed([task({ inProgress: true })]);
    renderTime();
    await rowButtons();

    await openStatuses(user);

    expect(
      screen
        .getAllByRole('menuitemradio')
        .map((o) => [o.textContent, o.getAttribute('aria-checked')]),
    ).toEqual([
      ['Do zrobienia', 'false'],
      ['W trakcie', 'true'],
      ['Zrobione', 'false'],
    ]);
  });

  it('picks a step from the keyboard', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await rowButtons();
    await openStatuses(user);

    await user.keyboard('{ArrowDown}{Enter}');

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({
      inProgress: true,
      done: false,
    });
  });

  it('finishes the task when a step is held for about a second and a half', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await rowButtons();
    await openStatuses(user);
    const option = await screen.findByRole('menuitemradio', {
      name: 'W trakcie',
    });

    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.pointerDown(option, { button: 0 });
    act(() => vi.advanceTimersByTime(1400));
    expect(backend.writes()).toHaveLength(0);
    act(() => vi.advanceTimersByTime(200));
    fireEvent.pointerUp(option);
    fireEvent.click(option);
    vi.useRealTimers();

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({
      done: true,
      inProgress: false,
    });
  });

  it('picks only the pressed step when it is released early', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await rowButtons();
    await openStatuses(user);
    const option = await screen.findByRole('menuitemradio', {
      name: 'W trakcie',
    });

    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.pointerDown(option, { button: 0 });
    act(() => vi.advanceTimersByTime(500));
    fireEvent.pointerUp(option);
    fireEvent.click(option);
    act(() => vi.advanceTimersByTime(2000));
    vi.useRealTimers();

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]!.body).toMatchObject({
      done: false,
      inProgress: true,
    });
  });

  it('opens the edit form from the more menu', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    renderTime();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Raport miesięczny' }),
    );

    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Edytuj zadanie: Raport miesięczny',
      }),
    );

    expect(
      within(await screen.findByRole('dialog')).getByRole('textbox', {
        name: 'Nazwa',
      }),
    ).toHaveValue('Raport miesięczny');
  });
});
