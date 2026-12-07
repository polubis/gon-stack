import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Main } from '../presentation/main';
import { answerApi, readBody, startBackend } from './dashboard-backend';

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
  await screen.findByText('Limity');
};

describe('dashboard spending chart', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-10-10T12:00:00Z'),
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('emphasises the current period by default', async () => {
    await open();

    const tabs = screen.getByRole('tablist', { name: 'Wyróżniony okres' });
    expect(within(tabs).getByRole('tab', { name: 'Aktualny' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('switches emphasis to the previous period', async () => {
    await open();

    await userEvent.click(screen.getByRole('tab', { name: 'Poprzedni' }));

    expect(screen.getByRole('tab', { name: 'Poprzedni' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Aktualny' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it('lists both periods in the chart table', async () => {
    await open();

    const table = screen.getByRole('table', { name: 'Wydatki w czasie' });

    expect(
      within(table).getByRole('columnheader', { name: 'Poprzedni okres' }),
    ).toBeInTheDocument();
  });
});
