import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, periodContaining, todayDay } from '@/shared/period/period';
import { Main } from '../presentation/main';
import { http, HttpResponse } from 'msw';
import { answerApi, readBody, startBackend } from './finance-backend';

const CATEGORY = {
  id: 'c-1',
  name: 'Rozrywka',
  icon: 'cart',
  color: '#16a34a',
};

const rule = () => ({
  id: 'r-1',
  name: 'Netflix',
  cost: 30,
  interval: 'monthly',
  startDate: addDays(todayDay(), 5),
  endDate: null,
  lastMaterializedDate: null,
  active: true,
  paymentMethod: 'Karta',
  categoryId: 'c-1',
  items: [],
});

const charged = () => ({
  id: 'r-1:charged',
  merchant: 'Netflix',
  date: new Date().toISOString(),
  amount: 30,
  categoryId: 'c-1',
  paymentMethod: 'Karta',
  isBill: true,
  source: 'manual',
  device: null,
  recurringId: 'r-1',
  occurrenceDate: todayDay(),
  items: [],
});

const server = startBackend();

let calls: ReturnType<typeof answerApi> = [];

const stubApi = (reads: Parameters<typeof readBody>[1]) => {
  calls = answerApi(server, ({ method, url }) =>
    method === 'DELETE' ? { code: 200, ok: true } : readBody(url, reads),
  );
};

const deletes = () => calls.filter((c) => c.method === 'DELETE');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 9, 10, 12) });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('upcoming payment', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/app/');
    stubApi({ recurring: [rule()], categories: [CATEGORY] });
  });
  const card = async () =>
    within(await screen.findByRole('region', { name: 'Wydatki' }));

  it('sits in the expense list, marked and counted nowhere', async () => {
    render(<Main />);
    const list = await card();

    const row = await list.findByRole('button', { name: /Netflix/ });

    expect(within(row).queryByText('Nadchodzący')).toBeNull();
    expect(within(row).getByText('Cykliczny, nadchodzący')).toBeInTheDocument();
    expect(row).toHaveAccessibleName(/nie wliczone do sumy/);
    expect(row).not.toHaveTextContent('-30,00');
    expect(list.getByText('0 wydatków')).toBeVisible();
    expect(list.queryByText('Brak wydatków w tym okresie.')).toBeNull();
  });

  it('offers no row actions: nothing was spent yet', async () => {
    render(<Main />);
    const list = await card();
    await list.findByRole('button', { name: /Netflix/ });

    expect(list.queryByRole('button', { name: 'Więcej: Netflix' })).toBeNull();
  });

  it('goes to the full list when it falls beyond the selected period', async () => {
    const user = userEvent.setup();
    const nextMonth = addDays(periodContaining('month', todayDay()).to, 1);
    stubApi({
      recurring: [{ ...rule(), startDate: nextMonth }],
      categories: [CATEGORY],
    });
    render(<Main />);
    const list = await card();

    expect(await list.findByText('Brak wydatków w tym okresie.')).toBeVisible();
    expect(list.queryByText('Netflix')).toBeNull();

    await user.click(list.getByRole('button', { name: 'Pokaż wszystkie' }));

    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByRole('button', { name: /Netflix/ })).toBeVisible();
  });

  it('is left out of a past period', async () => {
    window.history.replaceState(null, '', '/app/?month=2026-09');
    render(<Main />);
    const list = await card();

    expect(await list.findByText('Brak wydatków w tym okresie.')).toBeVisible();
    expect(list.queryByText('Netflix')).toBeNull();
    expect(list.queryByRole('button', { name: 'Pokaż wszystkie' })).toBeNull();
  });

  it('obeys the filters like any expense', async () => {
    window.history.replaceState(null, '', '/app/?q=kino');
    render(<Main />);
    const list = await card();

    expect(await list.findByText(/Brak wyników dla „kino”/)).toBeVisible();
    expect(list.queryByText('Netflix')).toBeNull();
  });
  it('follows the category chips', async () => {
    stubApi({
      recurring: [rule()],
      expenses: [{ ...charged(), id: 'e-1', categoryId: 'c-2' }],
      categories: [CATEGORY, { ...CATEGORY, id: 'c-2', name: 'Dom' }],
    });
    const user = userEvent.setup();
    render(<Main />);
    const list = await card();
    await list.findByText('Cykliczny, nadchodzący');

    await user.click(list.getByRole('button', { name: 'Dom 1' }));

    expect(list.queryByText('Cykliczny, nadchodzący')).toBeNull();
  });

  it('carries its date when the list is sorted by amount', async () => {
    window.history.replaceState(null, '', '/app/?kind=all&sort=amount');
    render(<Main />);
    const list = await card();

    const row = await list.findByRole('button', { name: /Netflix/ });

    expect(row).toHaveTextContent('15 paź 2026');
  });

  it('says that editing reaches this and the following payments', async () => {
    const user = userEvent.setup();
    render(<Main />);
    await user.click(await screen.findByRole('button', { name: /Netflix/ }));
    const dialog = within(await screen.findByRole('dialog'));

    expect(dialog.getByText(/wybierzesz, czy zmiana dotyczy/)).toBeVisible();
  });

  it('asks how far a save reaches and sends the choice with the payment day', async () => {
    const user = userEvent.setup();
    let saved: Record<string, unknown> | null = null;
    server.use(
      http.put('/api/recurring/:id/', async ({ request }) => {
        saved = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ code: 200, data: saved });
      }),
    );
    render(<Main />);
    await user.click(await screen.findByRole('button', { name: /Netflix/ }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Zapisz zmiany',
      }),
    );

    const choice = within(
      await screen.findByRole('dialog', { name: /Zapisać zmiany/ }),
    );
    expect(choice.getAllByRole('radio')).toHaveLength(4);
    await user.click(
      choice.getByRole('radio', { name: /Edytuj tylko następne/ }),
    );
    await user.click(choice.getByRole('button', { name: 'Zapisz zmiany' }));

    await waitFor(() => expect(saved).not.toBeNull());
    expect(saved).toMatchObject({
      scope: 'following',
      occurrenceDate: rule().startDate,
    });
  });

  const openRuleDeletion = async (user: ReturnType<typeof userEvent.setup>) => {
    render(<Main />);
    await user.click(await screen.findByRole('button', { name: /Netflix/ }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Usuń',
      }),
    );
    return within(
      await screen.findByRole('dialog', { name: /Usunąć wydatek cykliczny/ }),
    );
  };

  it('asks before deleting and says the rule goes, not the history', async () => {
    const user = userEvent.setup();

    const confirm = await openRuleDeletion(user);

    expect(deletes()).toHaveLength(0);
    expect(
      confirm.getAllByRole('radio').map((r) => r.closest('label')?.textContent),
    ).toEqual([
      expect.stringContaining('Usuń wszystkie'),
      expect.stringContaining('Usuń tylko ten'),
      expect.stringContaining('Usuń ten i następne'),
      expect.stringContaining('Usuń tylko następne'),
    ]);
  });

  it('deletes the rule once confirmed', async () => {
    const user = userEvent.setup();
    const confirm = await openRuleDeletion(user);

    await user.click(
      confirm.getByRole('radio', { name: /Usuń ten i następne/ }),
    );
    await user.click(confirm.getByRole('button', { name: 'Usuń' }));

    await waitFor(() => expect(deletes()).toHaveLength(1));
    expect(deletes()[0]!.url).toBe('/api/recurring/r-1/');
    expect(deletes()[0]!.body).toEqual({
      scope: 'thisAndFollowing',
      occurrenceDate: rule().startDate,
    });
    // Closing steps Back asynchronously: let it land before the next test.
    await waitFor(() => expect(window.location.search).toBe(''));
  });
});

describe('upcoming payment with products', () => {
  const BREAD = {
    id: 'i-1',
    name: 'Chleb',
    unitPrice: 12,
    quantity: 2,
    discount: 1,
    categoryId: 'c-1',
  };

  beforeEach(() => {
    window.history.replaceState(null, '', '/app/');
    stubApi({
      recurring: [{ ...rule(), cost: 23, items: [BREAD] }],
      categories: [CATEGORY],
    });
  });

  it('shows the products and a cost that follows them', async () => {
    const user = userEvent.setup();
    render(<Main />);
    await user.click(await screen.findByRole('button', { name: /Netflix/ }));
    const dialog = within(await screen.findByRole('dialog'));

    expect(dialog.getByText('Produkty (1)')).toBeVisible();
    expect(dialog.getByLabelText('Koszt płatności')).toHaveValue('23');
    expect(dialog.getByLabelText('Koszt płatności')).toHaveAttribute(
      'readonly',
    );
  });

  it('saves an added product and the new total', async () => {
    const user = userEvent.setup();
    let saved: Record<string, unknown> | null = null;
    server.use(
      http.put('/api/recurring/:id/', async ({ request }) => {
        saved = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ code: 200, data: saved });
      }),
    );
    render(<Main />);
    await user.click(await screen.findByRole('button', { name: /Netflix/ }));
    const dialog = within(await screen.findByRole('dialog'));

    await user.click(dialog.getByRole('button', { name: /Dodaj produkt/ }));
    await user.type(screen.getByLabelText('Nazwa produktu'), 'Masło');
    await user.type(screen.getByLabelText('Cena'), '7');
    await user.click(screen.getByRole('button', { name: 'Gotowe' }));
    await waitFor(() =>
      expect(screen.queryByLabelText('Nazwa produktu')).not.toBeInTheDocument(),
    );
    await user.click(dialog.getByRole('button', { name: 'Zapisz zmiany' }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: /Zapisać zmiany/ }),
      ).getByRole('button', { name: 'Zapisz zmiany' }),
    );

    await waitFor(() => expect(saved).not.toBeNull());
    expect(saved).toMatchObject({ cost: 30, categoryId: 'c-1' });
    expect((saved as unknown as { items: unknown[] }).items).toHaveLength(2);
  });

  it('turns back to a manual cost when the last product goes', async () => {
    const user = userEvent.setup();
    render(<Main />);
    await user.click(await screen.findByRole('button', { name: /Netflix/ }));
    const dialog = within(await screen.findByRole('dialog'));

    await user.click(dialog.getByRole('button', { name: /Chleb/ }));
    await user.click(screen.getByRole('button', { name: /Usuń produkt/ }));
    await user.click(screen.getByRole('button', { name: 'Usuń' }));

    expect(await screen.findByText('Produkty (0)')).toBeVisible();
    expect(dialog.getByLabelText('Koszt płatności')).not.toHaveAttribute(
      'readonly',
    );
  });
});

describe('charged recurring expense', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/app/?modal=expense:r-1:charged');
    stubApi({
      recurring: [{ ...rule(), lastMaterializedDate: todayDay() }],
      expenses: [charged()],
      categories: [CATEGORY],
    });
  });
  it('says that editing touches only this expense', async () => {
    render(<Main />);
    const dialog = within(await screen.findByRole('dialog'));

    expect(dialog.getByText(/należy do serii cyklicznej/)).toBeVisible();
    expect(dialog.getByRole('link', { name: 'Edytuj' })).toBeVisible();
  });

  const openChargedDeletion = async (
    user: ReturnType<typeof userEvent.setup>,
  ) => {
    render(<Main />);
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Usuń',
      }),
    );
    return within(
      await screen.findByRole('dialog', { name: /Usunąć wydatek „Netflix”/ }),
    );
  };

  it('asks before deleting and says the rule and the others stay', async () => {
    const user = userEvent.setup();

    const confirm = await openChargedDeletion(user);

    expect(deletes()).toHaveLength(0);
    expect(confirm.getAllByRole('radio')).toHaveLength(4);
    expect(
      confirm.getByRole('radio', { name: /Usuń tylko ten/ }),
    ).toBeChecked();
  });

  it('deletes the expense with the chosen scope once confirmed', async () => {
    const user = userEvent.setup();
    const confirm = await openChargedDeletion(user);

    await user.click(confirm.getByRole('radio', { name: /Usuń wszystkie/ }));
    await user.click(confirm.getByRole('button', { name: 'Usuń' }));

    await waitFor(() => expect(deletes()).toHaveLength(1));
    expect(deletes()[0]!.url).toBe('/api/expenses/r-1:charged/');
    expect(deletes()[0]!.body).toEqual({ scope: 'all' });
    expect(deletes().some((c) => c.url.includes('/api/recurring/'))).toBe(
      false,
    );
    await waitFor(() => expect(window.location.search).toBe(''));
  });

  it('leaves the expense alone when the confirmation is cancelled', async () => {
    const user = userEvent.setup();
    render(<Main />);
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Usuń',
      }),
    );
    const confirm = within(
      await screen.findByRole('dialog', { name: /Usunąć wydatek „Netflix”/ }),
    );
    await user.click(confirm.getByRole('button', { name: 'Anuluj' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: /Usunąć wydatek/ }),
      ).not.toBeInTheDocument(),
    );
    expect(deletes()).toHaveLength(0);
  });
});

describe('many upcoming payments', () => {
  const rules = () =>
    Array.from({ length: 5 }, (_, i) => ({
      ...rule(),
      id: `r-${i}`,
      name: `Abonament ${i}`,
      startDate: addDays(todayDay(), 1 + i),
    }));

  beforeEach(() => {
    window.history.replaceState(null, '', '/app/');
    stubApi({ recurring: rules(), categories: [CATEGORY] });
  });

  const card = async () =>
    within(await screen.findByRole('region', { name: 'Wydatki' }));

  const showAll = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(
      await (await card()).findByRole('button', { name: 'Pokaż wszystkie' }),
    );
    return within(await screen.findByRole('dialog'));
  };

  it('keeps only the two nearest on the card', async () => {
    render(<Main />);
    const list = await card();
    await list.findByRole('button', { name: /Abonament 0/ });

    expect(list.getAllByRole('button', { name: /Abonament/ })).toHaveLength(2);
    expect(list.getByRole('button', { name: /Abonament 1/ })).toBeVisible();
  });

  it('lists every payment with the expenses in the full list', async () => {
    stubApi({
      recurring: rules(),
      expenses: [{ ...charged(), id: 'e-1', merchant: 'Kino' }],
      categories: [CATEGORY],
    });
    const user = userEvent.setup();
    render(<Main />);

    const dialog = await showAll(user);

    expect(dialog.getAllByRole('button', { name: /Abonament/ })).toHaveLength(
      5,
    );
    expect(dialog.getByRole('button', { name: 'Więcej: Kino' })).toBeVisible();
    expect(dialog.getByText(/nadchodzące nie są wliczone/)).toBeVisible();
  });

  it('opens a payment from the full list over it', async () => {
    const user = userEvent.setup();
    render(<Main />);
    const dialog = await showAll(user);

    await user.click(dialog.getByRole('button', { name: /Abonament 4/ }));

    expect(
      await screen.findByRole('dialog', { name: /Abonament 4/ }),
    ).toBeVisible();
    expect(screen.queryAllByRole('dialog', { hidden: true })).toHaveLength(2);
  });

  it('offers no button when the card already shows everything', async () => {
    stubApi({ recurring: rules().slice(0, 2), categories: [CATEGORY] });
    render(<Main />);
    const list = await card();
    await list.findByRole('button', { name: /Abonament 1/ });

    expect(list.queryByRole('button', { name: 'Pokaż wszystkie' })).toBeNull();
  });
});
