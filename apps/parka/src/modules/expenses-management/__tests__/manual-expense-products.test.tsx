import { render, screen, waitFor, within } from '@testing-library/react';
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
import {
  CATEGORY,
  closeProduct,
  mockBackend,
  OTHER,
  server,
} from './new-expense-backend';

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

describe('adding a manual expense with products', () => {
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

  it('locks the amount and counts the products once there are some', async () => {
    mockBackend();
    const user = await open();
    await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');

    await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
    await closeProduct(user);
    await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
    await closeProduct(user);

    expect(screen.getByLabelText(/^Kwota/)).toHaveAttribute('readonly');
    expect(screen.getByText('Produkty (2)')).toBeVisible();
  });

  it('sums products into the amount', async () => {
    const written = mockBackend();
    const user = await open();
    await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');
    await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
    await user.type(screen.getByLabelText('Nazwa produktu'), 'Chleb');
    await user.type(screen.getByLabelText('Cena'), '3,20');
    await user.clear(screen.getByLabelText('Ilość'));
    await user.type(screen.getByLabelText('Ilość'), '2');
    await closeProduct(user);
    await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
    await user.type(screen.getByLabelText('Nazwa produktu'), 'Bułka');
    await closeProduct(user);

    await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]!.body).toMatchObject({ amount: 6.4 });
    expect(written[0]!.body.items).toHaveLength(2);
  });

  it('edits a product in a popup over the form', async () => {
    mockBackend();
    const user = await open();

    await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
    await user.type(screen.getByLabelText('Nazwa produktu'), 'Chleb');
    const popup = screen.getByRole('dialog', { name: 'Chleb' });
    await user.click(within(popup).getByRole('button', { name: 'Gotowe' }));

    expect(await screen.findByRole('button', { name: /Chleb/ })).toBeVisible();
    expect(screen.queryByLabelText('Nazwa produktu')).not.toBeInTheDocument();
  });

  it('reopens a product popup from its row', async () => {
    mockBackend();
    const user = await open();
    await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
    await user.type(screen.getByLabelText('Nazwa produktu'), 'Chleb');
    await closeProduct(user);

    await user.click(screen.getByRole('button', { name: /Chleb/ }));

    expect(screen.getByLabelText('Nazwa produktu')).toHaveValue('Chleb');
  });

  it('takes a removed product out of the amount', async () => {
    mockBackend();
    const user = await open();

    await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
    await user.type(screen.getByLabelText('Cena'), '10');
    await user.click(screen.getByRole('button', { name: 'Usuń produkt' }));
    await user.click(screen.getByRole('button', { name: 'Usuń' }));

    expect(await screen.findByText('Produkty (0)')).toBeVisible();
    expect(screen.getByLabelText('Kwota')).not.toHaveAttribute('readonly');
  });

  it('keeps the product when removing it is cancelled', async () => {
    mockBackend();
    const user = await open();

    await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
    await user.type(screen.getByLabelText('Nazwa produktu'), 'Chleb');
    await user.click(screen.getByRole('button', { name: 'Usuń produkt' }));
    expect(
      await screen.findByRole('dialog', { name: 'Usunąć produkt?' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Anuluj' }));

    expect(await screen.findByLabelText('Nazwa produktu')).toHaveValue('Chleb');
  });

  describe('category', () => {
    const saveWithProducts = async (user: Awaited<ReturnType<typeof open>>) => {
      await user.type(screen.getByLabelText('Sklep'), 'Sklep');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));
    };

    it('takes the category of the only product', async () => {
      const written = mockBackend([CATEGORY, OTHER]);
      const user = await open();

      await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
      await user.type(screen.getByLabelText('Nazwa produktu'), 'Kino');
      await user.type(screen.getByLabelText('Cena'), '5');
      await pickOption(
        user,
        screen.getByLabelText('Kategoria produktu'),
        'Rozrywka',
      );
      await closeProduct(user);

      expect(screen.getByText('Rozrywka', { selector: 'p' })).toBeVisible();
      await saveWithProducts(user);
      await waitFor(() => expect(written).toHaveLength(1));
      expect(written[0]!.body).toMatchObject({ categoryId: 'c-2' });
    });

    it('has no category when products differ', async () => {
      const written = mockBackend([CATEGORY, OTHER]);
      const user = await open();

      await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
      await user.type(screen.getByLabelText('Nazwa produktu'), 'Chleb');
      await user.type(screen.getByLabelText('Cena'), '5');
      await pickOption(
        user,
        screen.getByLabelText('Kategoria produktu'),
        'Spożywcze',
      );
      await closeProduct(user);
      await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
      await user.type(screen.getByLabelText('Nazwa produktu'), 'Kino');
      await closeProduct(user);

      expect(screen.getByText('Wiele kategorii')).toBeVisible();
      await saveWithProducts(user);
      await waitFor(() => expect(written).toHaveLength(1));
      expect(written[0]!.body).toMatchObject({ categoryId: null });
    });

    it('hides the category picker while a product is added', async () => {
      mockBackend([CATEGORY, OTHER]);
      const user = await open();

      await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));

      expect(screen.queryByRole('combobox', { name: 'Kategoria' })).toBeNull();
    });

    it('lets the user pick again after removing every product', async () => {
      mockBackend([CATEGORY, OTHER]);
      const user = await open();
      await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));

      await user.click(screen.getByRole('button', { name: 'Usuń produkt' }));
      await user.click(screen.getByRole('button', { name: 'Usuń' }));

      expect(
        await screen.findByRole('combobox', { name: 'Kategoria' }),
      ).toBeVisible();
    });
  });
});
