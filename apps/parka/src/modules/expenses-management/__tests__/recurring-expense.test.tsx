import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { pickOption } from '@/__tests__/pick-option';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { closeProduct, mockBackend, server } from './new-expense-backend';

const { navigateTo, handoff } = vi.hoisted(() => ({
  navigateTo: vi.fn(),
  handoff: { file: null as File | null },
}));

// jsdom cannot read the data URL the real hand-off stores in sessionStorage.
vi.mock('@/shared/receipt-handoff/receipt-handoff', () => ({
  takeReceipt: async () => handoff.file,
}));

vi.mock('@/shared/router/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/router/navigation')>()),
  navigateTo,
}));

const { Main } = await import('../presentation/main');

const open = async () => {
  const user = userEvent.setup();
  render(<Main />);
  await screen.findByRole('tablist', { name: 'Rodzaj wydatku' });
  return user;
};

describe('adding a recurring expense', () => {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/app/expenses/new/');
  });
  afterEach(() => {
    server.resetHandlers();
    handoff.file = null;
    navigateTo.mockClear();
  });
  afterAll(() => server.close());

  describe('recurring expense', () => {
    it('switches the form with the type tab', async () => {
      mockBackend();
      const user = await open();

      await user.click(screen.getByRole('tab', { name: 'Cykliczny' }));

      expect(screen.getByLabelText('Koszt płatności')).toBeVisible();
      expect(window.location.search).toBe('?type=recurring');
    });

    it('refuses a rule without a cost', async () => {
      const written = mockBackend();
      const user = await open();
      await user.click(screen.getByRole('tab', { name: 'Cykliczny' }));

      await user.type(screen.getByLabelText('Nazwa'), 'Netflix');
      await user.type(screen.getByLabelText('Koszt płatności'), '0');
      await user.click(
        screen.getByRole('button', { name: 'Dodaj wydatek cykliczny' }),
      );

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Podaj kwotę większą od zera.',
      );
      expect(written).toHaveLength(0);
    });

    it('opens on the recurring tab when the link asks for it', async () => {
      window.history.replaceState(
        null,
        '',
        '/app/expenses/new/?type=recurring',
      );
      mockBackend();
      await open();

      expect(screen.getByRole('tab', { name: 'Cykliczny' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('opens the categories list over the rule form', async () => {
      mockBackend();
      const user = await open();
      await user.click(screen.getByRole('tab', { name: 'Cykliczny' }));
      await user.type(screen.getByLabelText('Nazwa'), 'Netflix');

      await user.click(
        screen.getByRole('button', { name: 'Zarządzaj kategoriami' }),
      );
      const list = await screen.findByRole('dialog', { name: 'Kategorie' });
      await user.click(within(list).getByRole('button', { name: 'Zamknij' }));

      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: 'Kategorie' })).toBeNull(),
      );
      expect(screen.getByLabelText('Nazwa')).toHaveValue('Netflix');
    });

    it('saves the rule and opens the finance', async () => {
      const written = mockBackend();
      const user = await open();

      await user.click(screen.getByRole('tab', { name: 'Cykliczny' }));
      await user.type(screen.getByLabelText('Nazwa'), 'Netflix');
      await user.type(screen.getByLabelText('Koszt płatności'), '30');
      await pickOption(
        user,
        screen.getByLabelText('Częstotliwość'),
        'Co tydzień',
      );
      fireEvent.change(screen.getByLabelText(/^Pierwsza płatność/), {
        target: { value: '2025-05-15' },
      });
      fireEvent.change(screen.getByLabelText(/^Koniec/), {
        target: { value: '2025-12-31' },
      });
      await user.click(
        screen.getByRole('button', { name: 'Dodaj wydatek cykliczny' }),
      );

      await waitFor(() =>
        expect(navigateTo).toHaveBeenCalledWith('/app/?month=2025-05'),
      );
      expect(written[0]).toMatchObject({
        url: '/api/recurring/',
        body: {
          name: 'Netflix',
          cost: 30,
          active: true,
          interval: 'weekly',
          startDate: '2025-05-15',
          endDate: '2025-12-31',
        },
      });
    });
  });

  describe('recurring expense with products', () => {
    const addProduct = async (
      user: ReturnType<typeof userEvent.setup>,
      name: string,
      price: string,
    ) => {
      await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
      await user.type(screen.getByLabelText('Nazwa produktu'), name);
      await user.type(screen.getByLabelText('Cena'), price);
      await closeProduct(user);
    };

    it('takes the cost and category from the products', async () => {
      mockBackend();
      const user = await open();

      await user.click(screen.getByRole('tab', { name: 'Cykliczny' }));
      await addProduct(user, 'Chleb', '12');

      expect(screen.getByLabelText('Koszt płatności')).toHaveValue('12');
      expect(screen.getByLabelText('Koszt płatności')).toHaveAttribute(
        'readonly',
      );
    });

    it('saves the products with the rule', async () => {
      const written = mockBackend();
      const user = await open();

      await user.click(screen.getByRole('tab', { name: 'Cykliczny' }));
      await user.type(screen.getByLabelText('Nazwa'), 'Zakupy');
      await addProduct(user, 'Chleb', '12');
      await user.click(
        screen.getByRole('button', { name: 'Dodaj wydatek cykliczny' }),
      );

      await waitFor(() => expect(written).toHaveLength(1));
      expect(written[0]).toMatchObject({
        url: '/api/recurring/',
        body: {
          name: 'Zakupy',
          cost: 12,
          categoryId: 'c-1',
          items: [{ name: 'Chleb', unitPrice: 12, quantity: 1, discount: 0 }],
        },
      });
    });

    it('does not save a product without a name', async () => {
      const written = mockBackend();
      const user = await open();

      await user.click(screen.getByRole('tab', { name: 'Cykliczny' }));
      await user.type(screen.getByLabelText('Nazwa'), 'Zakupy');
      await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
      await closeProduct(user);
      await user.click(
        screen.getByRole('button', { name: 'Dodaj wydatek cykliczny' }),
      );

      expect(screen.getByLabelText('Nazwa produktu')).toBeInvalid();
      expect(written).toHaveLength(0);
    });
  });
});
