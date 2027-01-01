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
import { CATEGORY, mockBackend, server } from './new-expense-backend';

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

describe('adding an expense on its own page', () => {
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

  it('offers the expense type above the form and no receipt upload', async () => {
    mockBackend();
    await open();

    expect(screen.getByRole('tab', { name: 'Normalny' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Cykliczny' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Wgraj z pliku' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Zrób zdjęcie' }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText('Sklep')).toBeVisible();
  });

  it('opens the categories list over the form and shows a category added there', async () => {
    const categories = [CATEGORY];
    mockBackend(categories);
    server.use(
      http.post('/api/categories/', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        categories.push(body as (typeof categories)[number]);
        return HttpResponse.json({ code: 201, data: body });
      }),
    );
    const user = await open();

    await user.click(
      await screen.findByRole('button', { name: 'Zarządzaj kategoriami' }),
    );
    const list = await screen.findByRole('dialog', { name: 'Kategorie' });
    await user.click(within(list).getByRole('button', { name: /Dodaj$/ }));
    await user.type(
      await screen.findByRole('textbox', { name: 'Nazwa' }),
      'Kultura',
    );
    await user.click(screen.getByRole('button', { name: /^Dodaj kategorię$/ }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Kategorie' }),
      ).getByRole('button', { name: 'Zamknij' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Kategorie' })).toBeNull(),
    );
    await user.click(screen.getByRole('combobox', { name: /Kategoria/ }));
    expect(
      await screen.findByRole('option', { name: 'Kultura' }),
    ).toBeVisible();
  });

  it('shows the total next to the save button', async () => {
    mockBackend();
    await open();

    const bar = screen
      .getByRole('button', { name: 'Dodaj wydatek' })
      .closest('[data-modal-footer]') as HTMLElement;

    expect(bar).toHaveTextContent('Razem');
  });

  it('shows the form in a popup that closes back to the finance', async () => {
    mockBackend();
    const user = await open();

    const popup = screen.getByRole('dialog', { name: 'Nowy wydatek' });
    await user.click(within(popup).getByRole('button', { name: 'Zamknij' }));

    expect(navigateTo).toHaveBeenCalledWith('/app/');
  });

  it('shows the load error and no "no categories" state when categories fail', async () => {
    mockBackend([]);
    server.use(
      http.get('/api/categories/', () =>
        HttpResponse.json(
          { code: 500, message: 'Kategorie chwilowo niedostępne' },
          { status: 500 },
        ),
      ),
    );
    await open();

    expect(
      await screen.findByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
    expect(
      screen.queryByText('Nie masz jeszcze kategorii'),
    ).not.toBeInTheDocument();
  });

  it('shows the "no categories" state when categories load empty', async () => {
    mockBackend([]);
    await open();

    expect(
      await screen.findByRole('heading', {
        name: 'Nie masz jeszcze kategorii',
      }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Spróbuj ponownie' }),
    ).not.toBeInTheDocument();
  });

  it('loads the categories on retry after a load error', async () => {
    mockBackend();
    let attempts = 0;
    server.use(
      http.get('/api/categories/', () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json(
              { code: 500, message: 'Kategorie chwilowo niedostępne' },
              { status: 500 },
            )
          : HttpResponse.json({ code: 200, data: [CATEGORY] });
      }),
    );
    const user = await open();

    await user.click(
      await screen.findByRole('button', { name: 'Spróbuj ponownie' }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Spróbuj ponownie' }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByText('Nie masz jeszcze kategorii'),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('combobox', { name: /Kategoria/ }));
    expect(
      await screen.findByRole('option', { name: CATEGORY.name }),
    ).toBeVisible();
  });
});
