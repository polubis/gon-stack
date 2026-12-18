import { http, HttpResponse } from 'msw';
import {
  render,
  screen,
  waitFor,
  within,
  type RenderResult,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
import { mockBackend, mockScan, photo, server } from './new-expense-backend';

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

let view: RenderResult;

const open = async () => {
  const user = userEvent.setup();
  view = render(<Main />);
  await screen.findByRole('tablist', { name: 'Rodzaj wydatku' });
  return user;
};

/** A photo picked in the "Dodaj" menu reaches the page through the hand-off. */
const upload = async (_user: Awaited<ReturnType<typeof open>>, file: File) => {
  handoff.file = file;
  view.unmount();
  await open();
};

describe('adding a recurring expense from a receipt photo', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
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

  describe('recurring expense from a receipt photo', () => {
    const openRecurring = async () => {
      const user = await open();
      await user.click(screen.getByRole('tab', { name: 'Cykliczny' }));
      return user;
    };

    it('fills the name, method and products from an uploaded receipt', async () => {
      mockBackend();
      mockScan();
      const user = await openRecurring();

      await upload(user, photo());

      expect(await screen.findByLabelText('Nazwa')).toHaveValue('Biedronka');
      expect(screen.getByLabelText('Metoda płatności')).toHaveValue('Karta');
      expect(screen.getByText('Produkty (1)')).toBeVisible();
      expect(screen.getByLabelText('Koszt płatności')).toHaveValue('42.5');
      expect(screen.getByLabelText('Koszt płatności')).toHaveAttribute(
        'readonly',
      );
    });

    it('saves the scanned products with the rule', async () => {
      const written = mockBackend();
      mockScan();
      const user = await openRecurring();

      await upload(user, photo());
      await screen.findByLabelText('Nazwa');
      await user.click(
        screen.getByRole('button', { name: 'Dodaj wydatek cykliczny' }),
      );

      await waitFor(() => expect(written).toHaveLength(1));
      expect(written[0]).toMatchObject({
        url: '/api/recurring/',
        body: {
          name: 'Biedronka',
          cost: 42.5,
          categoryId: 'c-1',
          items: [{ name: 'Chleb', unitPrice: 42.5 }],
        },
      });
    });

    it('shows a retryable error when scanning fails', async () => {
      mockBackend();
      server.use(
        http.post('/api/receipts/scan/', () =>
          HttpResponse.json({ code: 500, message: 'boom' }),
        ),
      );
      const user = await openRecurring();

      await upload(user, photo());

      const alert = await screen.findByRole('alert');
      expect(within(alert).getByText('RECEIPT_SCAN')).toBeVisible();
      expect(
        within(alert).getByRole('button', { name: 'Spróbuj ponownie' }),
      ).toBeVisible();
    });
  });
});
