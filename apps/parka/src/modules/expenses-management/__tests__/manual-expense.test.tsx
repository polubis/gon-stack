import { http, HttpResponse } from 'msw';
import { render, screen, waitFor, within } from '@testing-library/react';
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
import {
  closeProduct,
  localInput,
  mockBackend,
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

const open = async () => {
  const user = userEvent.setup();
  render(<Main />);
  await screen.findByRole('tablist', { name: 'Rodzaj wydatku' });
  return user;
};

describe('adding a manual expense', () => {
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

  describe('manual expense', () => {
    it('saves the expense and opens the finance of its month', async () => {
      const written = mockBackend();
      const user = await open();

      await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');
      await user.type(screen.getByLabelText('Kwota'), '25');
      setDate('2025-04-10T14:30');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      await waitFor(() => expect(written).toHaveLength(1));
      expect(written[0]!.body).toMatchObject({
        merchant: 'Piekarnia',
        amount: 25,
        categoryId: 'c-1',
        source: 'manual',
        isBill: false,
        date: new Date(2025, 3, 10, 14, 30).toISOString(),
      });
    });

    it('refuses a zero amount with a field error until it is raised', async () => {
      const written = mockBackend();
      const user = await open();

      await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');
      await user.type(screen.getByLabelText('Kwota'), '0');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Podaj kwotę większą od zera.',
      );
      expect(screen.getByLabelText('Kwota')).toBeInvalid();
      expect(written).toHaveLength(0);

      await user.type(screen.getByLabelText('Kwota'), '{Backspace}3');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('prefills the date and time with the current moment', async () => {
      mockBackend();
      const before = localInput(new Date());
      await open();

      const input = screen.getByLabelText('Data i godzina');
      expect(input).toHaveAttribute('type', 'datetime-local');
      expect((input as HTMLInputElement).value >= before).toBe(true);
      expect((input as HTMLInputElement).value <= localInput(new Date())).toBe(
        true,
      );
    });

    it('saves the current moment in UTC when the date is left alone', async () => {
      const written = mockBackend();
      const user = await open();

      await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');
      await user.type(screen.getByLabelText('Kwota'), '25');
      const before = Date.now();
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      await waitFor(() => expect(written).toHaveLength(1));
      const saved = written[0]!.body.date as string;
      expect(saved).toMatch(/Z$/);
      // Prefilled with the minute of opening, so never later than the save.
      expect(Date.parse(saved)).toBeLessThanOrEqual(before);
      expect(before - Date.parse(saved)).toBeLessThan(5 * 60_000);
    });

    it('requires a date and time', async () => {
      mockBackend();
      await open();

      setDate('');

      expect(screen.getByLabelText('Data i godzina')).toBeRequired();
    });

    it('does not save without a date and time', async () => {
      const written = mockBackend();
      const user = await open();
      await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');
      await user.type(screen.getByLabelText('Kwota'), '25');
      setDate('');

      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      expect(written).toHaveLength(0);
    });

    it('saves which device the expense was created from', async () => {
      const written = mockBackend();
      const user = await open();

      await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');
      await user.type(screen.getByLabelText('Kwota'), '25');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      await waitFor(() => expect(written).toHaveLength(1));
      expect(written[0]!.body.device).toMatchObject({
        id: expect.any(String),
        name: expect.any(String),
        type: expect.stringMatching(/^(mobile|desktop|tablet)$/),
        avatar: null,
      });
    });

    it('keeps the same device id for the next expense', async () => {
      const written = mockBackend();
      const user = await open();

      for (const merchant of ['Piekarnia', 'Kiosk']) {
        await user.clear(screen.getByLabelText('Sklep'));
        await user.type(screen.getByLabelText('Sklep'), merchant);
        await user.clear(screen.getByLabelText('Kwota'));
        await user.type(screen.getByLabelText('Kwota'), '5');
        await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));
        await waitFor(() => expect(written.length).toBeGreaterThan(0));
        window.history.replaceState(null, '', '/app/expenses/new/');
      }

      const ids = written.map((w) => (w.body.device as { id: string }).id);
      expect(new Set(ids).size).toBe(1);
    });

    it('redirects to the month of the saved expense', async () => {
      mockBackend();
      const user = await open();

      await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');
      await user.type(screen.getByLabelText('Kwota'), '25');
      setDate('2025-04-15T09:00');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      await waitFor(() =>
        expect(navigateTo).toHaveBeenCalledWith('/app/?month=2025-04'),
      );
    });

    it('stays on the page and reports an error when saving fails', async () => {
      mockBackend();
      server.use(
        http.post('/api/expenses/', () =>
          HttpResponse.json({
            code: 500,
            type: 'internal-server',
            message: 'x',
          }),
        ),
      );
      const user = await open();

      await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');
      await user.type(screen.getByLabelText('Kwota'), '25');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));

      const toast = await screen.findByRole('alert');
      expect(toast).toHaveTextContent('Nie udało się dodać wydatku');
      expect(toast).toHaveTextContent('EXPENSE_CREATE_FAILED');
      expect(toast).toHaveTextContent('x');
      expect(
        within(toast).getByRole('button', { name: 'Spróbuj ponownie' }),
      ).toBeVisible();
      expect(navigateTo).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Sklep')).toHaveValue('Piekarnia');
    });

    it('cannot be saved before any category exists', async () => {
      mockBackend([]);
      await open();

      expect(
        screen.getByRole('button', { name: 'Dodaj kategorię' }),
      ).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Zarządzaj kategoriami' }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /Dodaj wydatek/ }),
      ).toBeDisabled();
    });

    it('keeps the typed expense while the first category is added', async () => {
      const categories: object[] = [];
      const written = mockBackend(categories);
      server.use(
        http.post('/api/categories/', async ({ request }) => {
          const body = (await request.json()) as Record<string, unknown>;
          categories.push(body);
          return HttpResponse.json({ code: 201, data: body });
        }),
      );
      const user = await open();
      await user.type(screen.getByLabelText('Sklep'), 'Piekarnia');
      await user.click(screen.getByRole('button', { name: /Dodaj produkt/ }));
      await user.type(screen.getByLabelText('Nazwa produktu'), 'Chleb');
      await user.type(screen.getByLabelText('Cena'), '5');
      await closeProduct(user);

      await user.click(screen.getByRole('button', { name: 'Dodaj kategorię' }));
      const list = await screen.findByRole('dialog', { name: 'Kategorie' });
      await user.click(within(list).getByRole('button', { name: /Dodaj$/ }));
      await user.type(
        await screen.findByRole('textbox', { name: 'Nazwa' }),
        'Kultura',
      );
      await user.click(
        within(
          screen.getByRole('dialog', { name: 'Nowa kategoria' }),
        ).getByRole('button', { name: 'Dodaj kategorię' }),
      );
      await user.click(
        within(
          await screen.findByRole('dialog', { name: 'Kategorie' }),
        ).getByRole('button', { name: 'Zamknij' }),
      );

      await waitFor(() =>
        expect(
          screen.queryByRole('button', { name: 'Dodaj kategorię' }),
        ).not.toBeInTheDocument(),
      );
      expect(screen.getByLabelText('Sklep')).toHaveValue('Piekarnia');
      await user.click(screen.getByRole('button', { name: /Dodaj wydatek/ }));
      await waitFor(() => expect(written).toHaveLength(1));
      const { id } = categories[0] as { id: string };
      expect(written[0]!.body).toMatchObject({
        categoryId: id,
        items: [{ name: 'Chleb', categoryId: id }],
      });
    });
  });

  it('shows the error with retry when the failure has no message', async () => {
    mockBackend();
    server.use(
      http.get('/api/categories/', () =>
        HttpResponse.json({ code: 500, type: 'internal-server' }),
      ),
    );
    window.history.replaceState(null, '', '/app/expenses/new/');
    render(<Main />);

    expect(
      await screen.findByText('Serwer nie podał przyczyny błędu.'),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
  });
});
