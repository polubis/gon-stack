import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { currentMonth } from '../domain/format';
import { Main } from '../presentation/main';
import { answerApi, readBody, startBackend } from './finance-backend';

const FOOD = { id: 'c-1', name: 'Jedzenie', icon: 'cart', color: '#16a34a' };
const FUEL = { id: 'c-2', name: 'Paliwo', icon: 'car', color: '#2563eb' };

const expense = (
  id: string,
  merchant: string,
  categoryId: string,
  paymentMethod: string,
  isBill = false,
) => ({
  id,
  merchant,
  date: `${currentMonth()}-02T10:00:00`,
  amount: 20,
  categoryId,
  paymentMethod,
  isBill,
  source: 'manual',
  device: null,
  recurringId: null,
  occurrenceDate: null,
  items: [],
});

const lastMonth = () => {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}`;
};

const server = startBackend();

const openFilters = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Filtry' }));
  return screen.findByRole('dialog', { name: 'Filtry' });
};

describe('finance filters', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/app/');
    answerApi(server, ({ url }) =>
      readBody(url, {
        expenses: [
          expense('e-1', 'Biedronka', 'c-1', 'Karta'),
          expense('e-2', 'Orlen', 'c-2', 'Gotówka'),
          expense('e-3', 'Prąd', 'c-1', 'Karta', true),
        ],
        categories: [FOOD, FUEL],
      }),
    );
  });

  it('narrows the expenses by category picked in the panel', async () => {
    render(<Main />);
    const panel = within(await openFilters());

    await userEvent.click(panel.getByRole('button', { name: 'Paliwo' }));

    const list = within(
      screen.getByRole('region', { name: 'Wydatki', hidden: true }),
    );
    expect(await list.findByText('Orlen')).toBeVisible();
    expect(list.queryByText('Biedronka')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /Filtry 1 \(aktywne\)/,
        hidden: true,
      }),
    ).toBeVisible();
  });

  it('names default categories in plain words in the panel', async () => {
    answerApi(server, ({ url }) =>
      readBody(url, {
        expenses: [expense('e-1', 'Biedronka', 'c-3', 'Karta')],
        categories: [
          FOOD,
          { id: 'c-3', name: 'category.other', icon: 'tag', color: '#64748b' },
        ],
      }),
    );
    render(<Main />);
    const panel = within(await openFilters());

    expect(await panel.findByRole('button', { name: 'Inne' })).toBeVisible();
    expect(panel.queryByText('category.other')).not.toBeInTheDocument();
  });

  it('offers the payment methods found in the expenses', async () => {
    render(<Main />);
    const panel = within(await openFilters());

    await userEvent.click(panel.getByRole('button', { name: 'Gotówka' }));

    const list = within(
      screen.getByRole('region', { name: 'Wydatki', hidden: true }),
    );
    expect(await list.findByText('Orlen')).toBeVisible();
    expect(list.queryByText('Prąd')).not.toBeInTheDocument();
  });

  it('flips the expenses order with the sort direction', async () => {
    answerApi(server, ({ url }) =>
      readBody(url, {
        expenses: [
          { ...expense('e-1', 'Biedronka', 'c-1', 'Karta'), amount: 10 },
          { ...expense('e-2', 'Orlen', 'c-2', 'Gotówka'), amount: 90 },
        ],
        categories: [FOOD, FUEL],
      }),
    );
    render(<Main />);
    const panel = within(await openFilters());
    await userEvent.click(panel.getByRole('radio', { name: 'Kwota' }));
    const merchants = () =>
      within(screen.getByRole('region', { name: 'Wydatki', hidden: true }))
        .getAllByText(/^(Biedronka|Orlen)$/)
        .map((node) => node.textContent);
    await waitFor(() => expect(merchants()).toEqual(['Orlen', 'Biedronka']));

    await userEvent.click(panel.getByRole('radio', { name: 'Rosnąco' }));

    await waitFor(() => expect(merchants()).toEqual(['Biedronka', 'Orlen']));
    expect(window.location.search).toContain('sort=amount');
    expect(window.location.search).toContain('dir=asc');
  });

  it('keeps only bills for the bill kind', async () => {
    render(<Main />);
    const panel = within(await openFilters());

    await userEvent.click(panel.getByRole('radio', { name: 'Rachunki' }));

    const list = within(
      screen.getByRole('region', { name: 'Wydatki', hidden: true }),
    );
    expect(await list.findByText('Prąd')).toBeVisible();
    expect(list.queryByText('Orlen')).not.toBeInTheDocument();
  });

  it('names the filters when nothing matches and clears them on demand', async () => {
    render(<Main />);
    const panel = within(await openFilters());

    await userEvent.type(panel.getByRole('searchbox'), 'xyz');

    expect(await screen.findByText('Brak wyników dla „xyz”')).toBeVisible();
    expect(
      screen.getByText(
        /^Żaden wydatek w okresie „.+” nie pasuje do filtrów\.$/,
      ),
    ).toBeInTheDocument();
    await userEvent.click(panel.getByRole('button', { name: 'Wyczyść' }));
    const list = within(
      screen.getByRole('region', { name: 'Wydatki', hidden: true }),
    );
    expect(await list.findByText('Orlen')).toBeVisible();
  });

  it('writes the filters to the link and restores them after reload', async () => {
    const first = render(<Main />);
    const panel = within(await openFilters());
    await userEvent.click(panel.getByRole('button', { name: 'Paliwo' }));
    expect(window.location.search).toContain('cat=c-2');
    first.unmount();

    render(<Main />);

    const list = within(
      await screen.findByRole('region', { name: 'Wydatki', hidden: true }),
    );
    expect(await list.findByText('Orlen')).toBeVisible();
    expect(list.queryByText('Biedronka')).not.toBeInTheDocument();
  });

  it('counts only the expenses of the shown period and follows its change', async () => {
    answerApi(server, ({ url }) =>
      readBody(url, {
        expenses: [
          expense('e-1', 'Biedronka', 'c-1', 'Karta'),
          expense('e-2', 'Orlen', 'c-2', 'Gotówka'),
          {
            ...expense('e-3', 'Stary rachunek', 'c-1', 'Karta'),
            date: `${lastMonth()}-15T10:00:00`,
          },
        ],
        categories: [FOOD, FUEL],
      }),
    );
    render(<Main />);
    const panel = within(await openFilters());

    const period = within(panel.getByRole('group', { name: 'Okres filtrów' }));
    expect(
      period.getByRole('button', { name: /^Wybierz miesiąc: / }),
    ).toBeVisible();
    expect(
      await panel.findByRole('button', { name: 'Pokaż wydatki: 2' }),
    ).toBeVisible();

    await userEvent.click(
      period.getByRole('button', { name: 'Poprzedni okres' }),
    );

    expect(
      await panel.findByRole('button', { name: 'Pokaż wydatki: 1' }),
    ).toBeVisible();
  });

  it('names the phrase on the empty category and chart cards', async () => {
    window.history.replaceState(null, '', '/app/?q=zzzqqq');
    render(<Main />);

    const messages = await screen.findAllByText(
      /Żaden wydatek nie pasuje do: „zzzqqq”\. Okres: /,
    );

    expect(messages).toHaveLength(2);
    expect(screen.queryByText(/pojawi się po dodaniu/)).not.toBeInTheDocument();
  });
});
