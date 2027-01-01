import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Main } from '@/modules/finance/presentation/main';
import {
  answerApi,
  readBody,
  startBackend,
} from '@/modules/finance/__tests__/finance-backend';

const SOURCES = [
  {
    id: 's-rent',
    name: 'Najem mieszkania',
    kind: 'rental',
    amount: 2300,
    dayOfMonth: 5,
    startMonth: '2026-01',
    active: true,
  },
  {
    id: 's-salary',
    name: 'Wynagrodzenie',
    kind: 'salary',
    amount: 9850,
    dayOfMonth: 10,
    startMonth: '2026-01',
    active: true,
  },
];

const INCOMES = [
  {
    id: 'i-1',
    name: 'Wynagrodzenie',
    kind: 'salary',
    amount: 9850,
    date: '2026-12-10',
    sourceId: 's-salary',
  },
];

const INVESTMENTS = [
  {
    id: 'inv-etf',
    name: 'ETF na indeks światowy',
    kind: 'etf',
    operations: [
      { id: 'o-1', type: 'contribution', date: '2026-11-12', amount: 1000 },
      { id: 'o-2', type: 'valuation', date: '2026-11-30', value: 1100 },
    ],
  },
];

const server = startBackend();

/** Finance reads as usual; wealth reads the given lists, writes echo the body. */
const stubApi = (wealthFails = false) =>
  answerApi(server, ({ url, method, body }) => {
    if (method === 'POST') return { code: 201, data: body };
    if (/income-sources|incomes|investments/.test(url) && wealthFails)
      return { code: 500, message: 'Database unavailable' };
    if (url.includes('income-sources')) return { code: 200, data: SOURCES };
    if (url.includes('incomes')) return { code: 200, data: INCOMES };
    if (url.includes('investments')) return { code: 200, data: INVESTMENTS };
    return readBody(url);
  });

const open = async (search: string) => {
  window.history.replaceState(null, '', `/app/${search}`);
  render(<Main />);
  await screen.findByRole('tablist', { name: 'Sekcje finansów' });
};

describe('finance sections', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-12-15T10:00:00Z'),
    });
  });
  afterEach(() => vi.useRealTimers());

  it('shows what came in and which monthly payment is late', async () => {
    stubApi();
    await open('?section=income');

    expect(await screen.findByText('Jeszcze do wpływu')).toBeVisible();
    const expected = screen.getByRole('region', { name: 'Stałe wpływy' });
    expect(within(expected).getByText('Spóźnione')).toBeVisible();
    expect(within(expected).getByText('Wpłynęło')).toBeVisible();
  });

  it('confirms a late payment from a form filled with what was expected', async () => {
    stubApi();
    await open('?section=income');

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Oznacz jako otrzymane: Najem mieszkania',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Wpływ: Najem mieszkania' }),
    );
    expect(form.getByRole('textbox', { name: /Kwota/ })).toHaveValue('2300');
    await userEvent.click(form.getByRole('button', { name: 'Zapisz' }));

    const received = within(screen.getByRole('region', { name: 'Wpływy' }));
    expect(await received.findByText('Najem mieszkania')).toBeVisible();
    expect(screen.queryByText('Spóźnione')).not.toBeInTheDocument();
  });

  it('moves between sections with the arrow keys and keeps the section in the link', async () => {
    stubApi();
    await open('');

    const expenses = screen.getByRole('tab', { name: 'Wydatki' });
    expect(expenses).toHaveAttribute('aria-selected', 'true');
    expenses.focus();
    await userEvent.keyboard('{ArrowRight}');

    expect(screen.getByRole('tab', { name: 'Przychody' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(window.location.search).toContain('section=income');
    expect(await screen.findByText('Jeszcze do wpływu')).toBeVisible();
  });

  it('updates a valuation and shows the new worth at once', async () => {
    stubApi();
    await open('?section=investments');

    await userEvent.click(
      await screen.findByRole('button', { name: /^ETF na indeks światowy:/ }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Aktualizuj wycenę' }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'ETF na indeks światowy' }),
    );
    await userEvent.type(
      form.getByRole('textbox', { name: /Wartość całej pozycji/ }),
      '1250',
    );
    expect(form.getByText(/wynik po tej wycenie: \+250,00/)).toBeVisible();
    await userEvent.click(form.getByRole('button', { name: 'Zapisz' }));

    const detail = await screen.findByRole('dialog', {
      name: 'ETF na indeks światowy',
    });
    expect(within(detail).getAllByText('1250,00 zł').length).toBeGreaterThan(0);
  });

  it('offers a retry when income and investments fail to load', async () => {
    stubApi(true);
    await open('?section=overview');

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('WEALTH_LOAD_FAILED')).toBeVisible();
    expect(
      within(alert).getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
  });
});
