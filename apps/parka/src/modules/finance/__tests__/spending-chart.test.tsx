import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Main } from '../presentation/main';
import { openStats } from './stats';
import { answerApi, readBody, startBackend } from './finance-backend';

const server = startBackend();

const expense = (id: string, date: string, amount: number) => ({
  id,
  merchant: `Sklep ${id}`,
  date,
  amount,
  categoryId: 'c-1',
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
});

const open = async () => {
  window.history.replaceState(null, '', '/app/');
  answerApi(server, ({ url }) =>
    readBody(url, {
      categories: [
        { id: 'c-1', name: 'Jedzenie', icon: 'cart', color: 'green' },
      ],
      expenses: [
        expense('e-1', '2026-10-10T10:00:00Z', 30),
        expense('e-2', '2026-09-10T10:00:00Z', 70),
      ],
    }),
  );
  render(<Main />);
  await openStats();
};

describe('finance spending chart', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-10-10T12:00:00Z'),
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('has no emphasis switch', async () => {
    await open();

    expect(
      screen.queryByRole('tablist', { name: 'Wyróżniony okres' }),
    ).not.toBeInTheDocument();
  });

  it('lists both periods in the chart table', async () => {
    await open();

    const table = screen.getByRole('table', { name: 'Wydatki w czasie' });

    expect(
      within(table).getByRole('columnheader', { name: 'Poprzedni okres' }),
    ).toBeInTheDocument();
  });
});
