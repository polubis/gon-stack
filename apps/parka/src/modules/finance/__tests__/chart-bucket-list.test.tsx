import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Main } from '../presentation/main';
import { openStats } from './stats';
import { answerApi, readBody, startBackend } from './finance-backend';

const expense = (
  id: string,
  merchant: string,
  date: string,
  categoryId = 'c-1',
) => ({
  id,
  merchant,
  date,
  amount: 12,
  categoryId,
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
});

const server = startBackend();

const open = async (search: string) => {
  window.history.replaceState(null, '', `/app/${search}`);
  answerApi(server, ({ url }) =>
    readBody(url, {
      categories: [
        { id: 'c-1', name: 'Jedzenie', icon: 'cart', color: 'green' },
        { id: 'c-2', name: 'Paliwo', icon: 'car', color: 'blue' },
      ],
      expenses: [
        expense('e-1', 'Sklep Marcowy', '2026-03-04T10:00:00Z'),
        expense('e-2', 'Stacja Marcowa', '2026-03-20T10:00:00Z', 'c-2'),
        expense('e-3', 'Sklep Kwietniowy', '2026-04-02T10:00:00Z'),
      ],
    }),
  );
  render(<Main />);
  await openStats();
};

const march = () =>
  screen.findByRole('button', { name: /^Mar 2026: .*pokaż wydatki/ });

describe('finance chart bucket list', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-10-10T12:00:00Z'),
    });
  });
  afterEach(() => vi.useRealTimers());

  it('opens the expenses of a month of the year chart, grouped per day', async () => {
    await open('?range=year&from=2026-01-01');

    await userEvent.click(await march());

    const list = within(
      await screen.findByRole('dialog', { name: 'Marzec 2026' }),
    );
    expect(list.getByText('Sklep Marcowy')).toBeVisible();
    expect(list.getByText('Stacja Marcowa')).toBeVisible();
    expect(list.queryByText('Sklep Kwietniowy')).not.toBeInTheDocument();
    expect(list.getAllByRole('heading', { level: 3 })).toHaveLength(2);
  });

  it('keeps the list in the URL so a reload restores it', async () => {
    await open('?range=year&from=2026-01-01');

    await userEvent.click(await march());
    await screen.findByRole('dialog', { name: 'Marzec 2026' });

    expect(new URLSearchParams(window.location.search).getAll('modal')).toEqual(
      ['stats', 'bucket:2026-03-01_2026-03-31'],
    );
  });

  it('says on top that the filters narrow the list and resets them', async () => {
    await open('?range=year&from=2026-01-01&cat=c-2');

    await userEvent.click(await march());

    const list = within(
      await screen.findByRole('dialog', { name: 'Marzec 2026' }),
    );
    expect(list.getByRole('note')).toHaveTextContent(
      'Listę zawężają filtry: Paliwo',
    );
    expect(list.getByText('Stacja Marcowa')).toBeVisible();
    expect(list.queryByText('Sklep Marcowy')).not.toBeInTheDocument();

    await userEvent.click(list.getByRole('button', { name: 'Resetuj filtry' }));

    expect(await list.findByText('Sklep Marcowy')).toBeVisible();
    expect(list.queryByRole('note')).not.toBeInTheDocument();
  });

  it('offers one reset inside the empty state when filters hide a whole month', async () => {
    await open('?range=year&from=2026-01-01&cat=c-2');

    await userEvent.click(
      await screen.findByRole('button', { name: /^Kwi 2026: .*pokaż wydatki/ }),
    );

    const list = within(
      await screen.findByRole('dialog', { name: 'Kwiecień 2026' }),
    );
    expect(await list.findByRole('status')).toHaveTextContent(
      'Brak wyników dla Paliwo',
    );
    expect(list.queryByRole('note')).not.toBeInTheDocument();

    await userEvent.click(list.getByRole('button', { name: 'Wyczyść filtry' }));

    expect(await list.findByText('Sklep Kwietniowy')).toBeVisible();
  });
});
