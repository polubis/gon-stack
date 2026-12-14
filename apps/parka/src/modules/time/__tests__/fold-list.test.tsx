import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime, TODAY } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const tasks = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    task({ id: `t-${i}`, title: `Zadanie ${i}`, day: TODAY, at: null }),
  );

describe('long task list of a day', () => {
  it('folds behind "Pokaż wszystkie" that opens every task in a popup', async () => {
    const user = userEvent.setup();
    backend.seed(tasks(12));
    renderTime('day');

    await user.click(
      await screen.findByRole('button', { name: 'Pokaż wszystkie' }),
    );

    const popup = within(await screen.findByRole('dialog'));
    expect(popup.getAllByText(/^Zadanie \d+$/)).toHaveLength(12);
  });

  it('shows a short list as it is, without the button', async () => {
    backend.seed(tasks(3));
    renderTime('day');

    await screen.findByText('Zadanie 0');

    expect(
      screen.queryByRole('button', { name: 'Pokaż wszystkie' }),
    ).not.toBeInTheDocument();
  });
});
