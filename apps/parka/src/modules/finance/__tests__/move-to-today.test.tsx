import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Main } from '../presentation/main';
import { answerApi, readBody, startBackend } from './finance-backend';

const server = startBackend();

const CATEGORY = {
  id: 'c-1',
  name: 'Jedzenie',
  icon: 'cart',
  color: '#16a34a',
};

const expense = (id: string, merchant: string, date: string) => ({
  id,
  merchant,
  date,
  amount: 3.2,
  categoryId: 'c-1',
  paymentMethod: 'Karta',
  isBill: false,
  source: 'manual',
  device: null,
  items: [
    {
      id: 'i-1',
      name: 'Chleb',
      unitPrice: 3.2,
      quantity: 1,
      discount: 0,
      categoryId: 'c-1',
    },
  ],
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 20, 13, 40));
  window.history.replaceState(null, '', '/app/');
});
afterEach(() => vi.useRealTimers());

describe('expense moved to today', () => {
  it('offers the move on an expense of another day', async () => {
    answerApi(server, ({ url }) =>
      readBody(url, {
        expenses: [expense('e-1', 'Piekarnia', '2026-10-12T10:00:00Z')],
        categories: [CATEGORY],
      }),
    );
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Piekarnia' }),
    );

    expect(
      await screen.findByRole('menuitem', {
        name: 'Przenieś na dzisiaj: Piekarnia',
      }),
    ).toBeVisible();
  });

  it('hides the move on an expense of today', async () => {
    answerApi(server, ({ url }) =>
      readBody(url, {
        expenses: [expense('e-1', 'Piekarnia', '2026-10-20T10:00:00Z')],
        categories: [CATEGORY],
      }),
    );
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Piekarnia' }),
    );

    expect(
      await screen.findByRole('menuitem', { name: /^Duplikuj/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: /Przenieś na dzisiaj/ }),
    ).toBeNull();
  });

  it('saves the expense on today', async () => {
    const calls = answerApi(server, ({ url }) =>
      readBody(url, {
        expenses: [expense('e-1', 'Piekarnia', '2026-10-12T10:00:00Z')],
        categories: [CATEGORY],
      }),
    );
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Piekarnia' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Przenieś na dzisiaj: Piekarnia',
      }),
    );

    await waitFor(() =>
      expect(calls.some((c) => c.method !== 'GET')).toBe(true),
    );
    const write = calls.find((c) => c.method !== 'GET')!;
    expect(JSON.stringify(write.body)).toContain('2026-10-20');
  });
});
