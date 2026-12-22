import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Main } from '../presentation/main';
import { openStats } from './stats';
import { answerApi, readBody } from './finance-backend';
import { expense, kind, server, TODAY } from './period-control-page';

describe('finance limit scaled to the period', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(TODAY) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const openWithLimit = async () => {
    window.history.replaceState(null, '', '/app/');
    answerApi(server, ({ url }) => {
      return readBody(url, {
        expenses: [
          {
            ...expense('e-limit', 'Sklep Limitowy', '2026-10-10T12:00:00Z'),
            amount: 10,
          },
        ],
        limits: [
          {
            id: 'l-0',
            scope: 'total',
            amount: 3100,
            alertAt: 80,
          },
        ],
      });
    });
    render(<Main />);
    await screen.findByRole('heading', { name: 'Wydatki' });
  };
  const stat = (label: string) =>
    screen.getByText(label).parentElement?.textContent ?? '';

  it('shows the whole monthly limit for a month', async () => {
    await openWithLimit();

    expect(stat('Do limitu na miesiąc')).toMatch(/3.?090,00/);
  });

  it('shows a seventh-of-a-month share for a week', async () => {
    await openWithLimit();

    await kind('Tydzień');

    expect(stat('Do limitu na tydzień')).toMatch(/690,00/);
  });

  it('shows one day of the limit for a day', async () => {
    await openWithLimit();

    await kind('Dzień');

    expect(stat('Do limitu na dzień')).toMatch(/90,00/);
  });

  it('shows twelve months of the limit for a year', async () => {
    await openWithLimit();

    await kind('Rok');

    expect(stat('Do limitu na rok')).toMatch(/37.190,00/);
  });

  it('labels the limits card with what the limit covers', async () => {
    await openWithLimit();

    await kind('Tydzień');
    await openStats();

    const card = screen.getByRole('region', { name: 'Limity' });
    expect(within(card).getByText(/Limit na tydzień/)).toBeTruthy();
  });
});
