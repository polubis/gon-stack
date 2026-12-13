import { screen, within } from '@testing-library/react';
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
  it('holds every task in the list box, with no button to open more', async () => {
    backend.seed(tasks(9));
    renderTime('day');

    const box = within(
      await screen.findByRole('group', { name: 'Lista zadań' }),
    );

    expect(await box.findAllByText(/^Zadanie \d$/)).toHaveLength(9);
    expect(
      screen.queryByRole('button', { name: /Pokaż (wszystkie|więcej)/ }),
    ).not.toBeInTheDocument();
  });
});
