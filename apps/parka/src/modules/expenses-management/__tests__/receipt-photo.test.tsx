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
import { stubNodeFormData } from '@/__tests__/stub-node-form-data';
import {
  CATEGORY,
  DRAFT,
  localInput,
  mockBackend,
  mockScan,
  OTHER,
  photo,
  server,
  setDate,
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

describe('adding an expense from a receipt photo', () => {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
  beforeEach(async () => {
    await stubNodeFormData();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/app/expenses/new/');
  });
  afterEach(() => {
    server.resetHandlers();
    handoff.file = null;
    navigateTo.mockClear();
    vi.unstubAllGlobals();
  });
  afterAll(() => server.close());

  describe('receipt photo', () => {
    beforeEach(() => mockBackend());

    it('fills the form from an uploaded receipt without extra steps', async () => {
      mockScan();
      const user = await open();

      await upload(user, photo());

      await waitFor(() =>
        expect(screen.getByLabelText('Sklep')).toHaveValue('Biedronka'),
      );
      expect(screen.getByText('Produkty (1)')).toBeVisible();
      expect(screen.getByLabelText(/^Kwota/)).toHaveValue('42.5');
    });

    it('saves a scanned expense as a receipt expense', async () => {
      mockScan();
      const written = mockBackend();
      const user = await open();

      await upload(user, photo());
      await screen.findByDisplayValue('Biedronka');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      await waitFor(() => expect(written).toHaveLength(1));
      expect(written[0]!.body).toMatchObject({
        merchant: 'Biedronka',
        amount: 42.5,
        source: 'receipt',
      });
    });

    it('saves each scanned item under the category matched from the user own', async () => {
      server.use(
        http.post('/api/receipts/scan/', () =>
          HttpResponse.json({
            code: 200,
            data: {
              ...DRAFT,
              items: [
                {
                  name: 'Kino',
                  unitPrice: 20,
                  quantity: 1,
                  discount: 0,
                  category: { status: 'assigned', categoryId: 'c-2' },
                },
                {
                  name: 'Chleb',
                  unitPrice: 5,
                  quantity: 1,
                  discount: 0,
                  category: { status: 'assigned', categoryId: 'c-1' },
                },
              ],
            },
          }),
        ),
      );
      const written = mockBackend([CATEGORY, OTHER]);
      const user = await open();

      await upload(user, photo());
      await screen.findByDisplayValue('Biedronka');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      await waitFor(() => expect(written).toHaveLength(1));
      const items = written[0]!.body.items as { categoryId: string }[];
      expect(items.map((i) => i.categoryId)).toEqual(['c-2', 'c-1']);
    });

    it('saves a scanned item under the user category when no own match', async () => {
      server.use(
        http.post('/api/receipts/scan/', () =>
          HttpResponse.json({
            code: 200,
            data: {
              ...DRAFT,
              items: [
                {
                  name: 'Kino',
                  unitPrice: 20,
                  quantity: 1,
                  discount: 0,
                  category: { status: 'assigned', categoryId: 'foreign' },
                },
              ],
            },
          }),
        ),
      );
      const written = mockBackend([CATEGORY]);
      const user = await open();

      await upload(user, photo());
      await screen.findByDisplayValue('Biedronka');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      await waitFor(() => expect(written).toHaveLength(1));
      const items = written[0]!.body.items as { categoryId: string }[];
      expect(items.map((i) => i.categoryId)).toEqual(['c-1']);
    });

    it('explains that a category is needed when the user has none', async () => {
      server.use(
        http.post('/api/receipts/scan/', () =>
          HttpResponse.json({
            code: 409,
            type: 'conflict',
            message: 'Add a category before scanning receipts',
          }),
        ),
      );
      mockBackend([]);
      const user = await open();

      await upload(user, photo());

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(
        'Add a category before scanning receipts',
      );
    });

    it('keeps the scanned timestamp when the day is unchanged', async () => {
      mockScan();
      const written = mockBackend();
      const user = await open();

      await upload(user, photo());
      await screen.findByDisplayValue('Biedronka');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      await waitFor(() => expect(written).toHaveLength(1));
      expect(written[0]!.body.date).toBe(DRAFT.date);
    });

    it('saves the scanned date and time after they are changed', async () => {
      mockScan();
      const written = mockBackend();
      const user = await open();

      await upload(user, photo());
      await screen.findByDisplayValue('Biedronka');
      setDate('2025-03-01T18:45');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      await waitFor(() => expect(written).toHaveLength(1));
      expect(written[0]!.body.date).toBe(
        new Date(2025, 2, 1, 18, 45).toISOString(),
      );
    });

    it('prefills a day-only scanned date with the current local time', async () => {
      server.use(
        http.post('/api/receipts/scan/', () =>
          HttpResponse.json({
            code: 200,
            data: { ...DRAFT, date: '2025-03-01' },
          }),
        ),
      );
      mockBackend();
      const user = await open();
      const before = localInput(new Date());

      await upload(user, photo());
      await screen.findByDisplayValue('Biedronka');

      const value = (
        screen.getByLabelText('Data i godzina') as HTMLInputElement
      ).value;
      expect(value.slice(0, 10)).toBe('2025-03-01');
      expect(value.slice(11) >= before.slice(11)).toBe(true);
      expect(value.slice(11) <= localInput(new Date()).slice(11)).toBe(true);
    });

    it('sends the photo to the scan endpoint as multipart', async () => {
      let sent = '';
      server.use(
        http.post('/api/receipts/scan/', async ({ request }) => {
          sent = `${request.headers.get('content-type')}\n${await request.text()}`;
          return HttpResponse.json({ code: 200, data: DRAFT });
        }),
      );
      const user = await open();

      await upload(user, photo());

      await waitFor(() => expect(sent).toContain('multipart/form-data'));
      expect(sent).toContain('name="file"');
    });

    const failFirstScan = () => {
      let attempts = 0;
      server.use(
        http.post('/api/receipts/scan/', () => {
          attempts += 1;
          return attempts === 1
            ? HttpResponse.json({
                code: 500,
                type: 'internal-server',
                message: 'x',
              })
            : HttpResponse.json({ code: 200, data: DRAFT });
        }),
      );
    };

    it('shows an error with its code when scanning fails', async () => {
      failFirstScan();
      const user = await open();

      await upload(user, photo());

      const alert = await screen.findByRole('alert');
      expect(within(alert).getByText('RECEIPT_SCAN')).toBeVisible();
    });

    it('scans again after the retry', async () => {
      failFirstScan();
      const user = await open();
      await upload(user, photo());
      const alert = await screen.findByRole('alert');

      await user.click(
        within(alert).getByRole('button', { name: 'Spróbuj ponownie' }),
      );

      await waitFor(() =>
        expect(screen.getByLabelText('Sklep')).toHaveValue('Biedronka'),
      );
    });

    it('goes back to a blank form after a failed scan', async () => {
      server.use(
        http.post('/api/receipts/scan/', () =>
          HttpResponse.json({
            code: 500,
            type: 'internal-server',
            message: 'x',
          }),
        ),
      );
      const user = await open();

      await upload(user, photo());
      const alert = await screen.findByRole('alert');
      await user.click(within(alert).getByRole('button', { name: 'Wróć' }));

      expect(screen.getByLabelText('Sklep')).toHaveValue('');
    });

    it('rejects a file that is not an image', async () => {
      const user = await open();

      await upload(user, photo('application/pdf'));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Wybierz plik ze zdjęciem paragonu.',
      );
    });

    it('rejects a photo over 10 MB', async () => {
      const user = await open();

      await upload(user, photo('image/jpeg', 10 * 1024 * 1024 + 1));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Maksymalny rozmiar to 10 MB.',
      );
    });

    it('goes back to a blank form when retrying a rejected file', async () => {
      const user = await open();
      await upload(user, photo('application/pdf'));
      const alert = await screen.findByRole('alert');

      await user.click(
        within(alert).getByRole('button', { name: 'Spróbuj ponownie' }),
      );

      expect(screen.getByLabelText('Sklep')).toHaveValue('');
    });
  });
});
