import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { currentMonth } from '../domain/format';
import { Main } from '../presentation/main';
import { answerApi, readBody, startBackend } from './finance-backend';

const CATEGORY = {
  id: 'c-1',
  name: 'Jedzenie',
  icon: 'cart',
  color: '#16a34a',
};

const expense = () => ({
  id: 'e-1',
  merchant: 'Piekarnia',
  date: `${currentMonth()}-02T10:00:00Z`,
  amount: 3.2,
  categoryId: 'c-1',
  paymentMethod: 'Karta',
  isBill: false,
  source: 'manual',
  device: { id: 'device-abc-123', name: 'Chrome on Windows', type: 'desktop' },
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

const server = startBackend();

describe('expense popup', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/app/?modal=expense:e-1');
    answerApi(server, ({ url }) =>
      readBody(url, { expenses: [expense()], categories: [CATEGORY] }),
    );
  });

  it('only shows the expense and its products', async () => {
    render(<Main />);
    const dialog = within(await screen.findByRole('dialog'));

    expect(dialog.getByText('Chleb')).toBeVisible();
    expect(dialog.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('shows each product without repeating its category', async () => {
    render(<Main />);
    const dialog = within(await screen.findByRole('dialog'));
    const row = dialog.getByText('Chleb').closest('li')!;

    expect(within(row).queryByText('Jedzenie')).not.toBeInTheDocument();
  });

  it('shows only name and price when the expense mixes categories', async () => {
    answerApi(server, ({ url }) =>
      readBody(url, {
        expenses: [{ ...expense(), categoryId: null }],
        categories: [CATEGORY],
      }),
    );
    render(<Main />);
    const dialog = within(await screen.findByRole('dialog'));
    const row = dialog.getByText('Chleb').closest('li')!;

    expect(within(row).queryByText('Jedzenie')).not.toBeInTheDocument();
  });

  it('shows the device it was created from with its id', async () => {
    render(<Main />);
    const dialog = within(await screen.findByRole('dialog'));

    expect(dialog.getByText('Chrome on Windows')).toBeVisible();
    expect(dialog.getByText('device-abc-123')).toBeVisible();
  });

  it('sends Edit to the edit page of that expense', async () => {
    render(<Main />);
    const dialog = within(await screen.findByRole('dialog'));

    expect(dialog.getByRole('link', { name: 'Edytuj' })).toHaveAttribute(
      'href',
      `/app/expenses/edit/?id=e-1&month=${currentMonth()}`,
    );
  });

  it('has no Duplicate in the popup; it lives under the row menu', async () => {
    render(<Main />);
    const dialog = within(await screen.findByRole('dialog'));

    expect(
      dialog.queryByRole('link', { name: /Duplikuj/ }),
    ).not.toBeInTheDocument();
  });

  it('duplicates from the row menu without opening the popup', async () => {
    window.history.replaceState(null, '', '/app/');
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Piekarnia' }),
    );

    expect(
      await screen.findByRole('menuitem', { name: 'Duplikuj: Piekarnia' }),
    ).toHaveAttribute(
      'href',
      `/app/expenses/new/?duplicate=e-1&month=${currentMonth()}`,
    );
    expect(screen.queryByText('Produkty (1)')).not.toBeInTheDocument();
  });

  it('opens one row menu when More is clicked in the list box', async () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      ...expense(),
      id: `e-${i + 1}`,
      merchant: `Sklep ${i + 1}`,
    }));
    answerApi(server, ({ url }) =>
      readBody(url, { expenses: many, categories: [CATEGORY] }),
    );
    window.history.replaceState(null, '', '/app/');
    const user = userEvent.setup();
    render(<Main />);
    const list = within(
      await screen.findByRole('group', { name: 'Lista wydatków' }),
    );

    await user.click(
      await list.findByRole('button', { name: 'Więcej: Sklep 1' }),
    );

    expect(await screen.findAllByRole('menu', { hidden: true })).toHaveLength(
      1,
    );
  });
});
