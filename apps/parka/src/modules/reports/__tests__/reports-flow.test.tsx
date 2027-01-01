import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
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
import { Main } from '../presentation/main';
import { expense, reportsBackend, TODAY } from './reports-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(TODAY);
});
afterEach(() => {
  server.resetHandlers();
  vi.useRealTimers();
});
afterAll(() => server.close());

const csvButton = () => screen.getByRole('button', { name: 'Pobierz CSV' });
const fullButton = () =>
  screen.getByRole('button', { name: 'Pobierz pełny raport' });
/** The page as read top to bottom, with plain spaces. */
const pageText = () =>
  screen.getByRole('main').textContent?.replace(/\s/g, ' ') ?? '';

const open = async () => {
  render(<Main />);
  await waitFor(() => expect(csvButton()).toBeEnabled());
};

describe('report screen', () => {
  it('keeps both downloads blocked while the month loads', async () => {
    reportsBackend(server);

    render(<Main />);

    expect(csvButton()).toBeDisabled();
    expect(fullButton()).toBeDisabled();
    expect(pageText()).not.toContain('zł');
    await waitFor(() => expect(fullButton()).toBeEnabled());
  });

  it('announces the first load once and falls silent when the month arrives', async () => {
    reportsBackend(server);

    render(<Main />);

    // `getByRole` also fails on a second status, so nothing is announced twice.
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Ładowanie danych');
    await waitFor(() => expect(status).toBeEmptyDOMElement());
    expect(pageText()).toContain('42,50 zł');
  });

  it('names the current month and leads back to settings', async () => {
    reportsBackend(server);

    await open();

    screen.getByRole('heading', { name: 'Raport' });
    screen.getByText('kwiecień 2025');
    expect(screen.getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/app/settings/',
    );
  });

  it('sums only this month and counts its categories and active recurring', async () => {
    reportsBackend(server);

    await open();

    expect(pageText()).toContain('42,50 złŁączne wydatki');
    expect(pageText()).toContain('2Kategorie3Transakcje cykliczne');
  });

  it('counts every category of an expense split across products', async () => {
    const api = reportsBackend(server);
    api.expenses = [
      expense('e-1', 'Auchan', 20, {
        categoryId: null,
        items: [{ categoryId: 'c-1' }, { categoryId: 'c-2' }],
      }),
    ];

    await open();

    expect(pageText()).toContain('2Kategorie');
  });
});

describe('report of an empty month', () => {
  it('explains it, offers adding an expense and blocks downloads', async () => {
    const api = reportsBackend(server);
    api.expenses = [
      expense('e-3', 'Stary sklep', 99, { date: '2020-01-15T12:00:00.000Z' }),
    ];

    render(<Main />);

    await screen.findByRole('heading', {
      name: 'Brak wydatków w tym miesiącu',
    });
    screen.getByText(
      'Raport za kwiecień 2025 jest pusty. Dodaj wydatek, aby go pobrać.',
    );
    expect(screen.getByRole('link', { name: 'Dodaj wydatek' })).toHaveAttribute(
      'href',
      '/app/expenses/new/?month=2025-04',
    );
    expect(csvButton()).toBeDisabled();
    expect(fullButton()).toBeDisabled();
    expect(screen.queryByText('Łączne wydatki')).toBeNull();
  });
});

describe('report load failure', () => {
  it('shows the reason with a code and hides the month summary', async () => {
    const api = reportsBackend(server);
    api.failure = 'boom';

    render(<Main />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się wczytać raportu');
    expect(alert).toHaveTextContent('REPORTS_LOAD');
    expect(alert).toHaveTextContent('boom');
    expect(screen.queryByText('Twój miesiąc w liczbach')).toBeNull();
    expect(screen.queryByText('Brak wydatków w tym miesiącu')).toBeNull();
    expect(csvButton()).toBeDisabled();
    expect(fullButton()).toBeDisabled();
  });

  it('recovers the month on retry', async () => {
    const api = reportsBackend(server);
    api.failure = 'boom';
    render(<Main />);
    await screen.findByRole('alert');

    api.failure = null;
    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    await waitFor(() => expect(csvButton()).toBeEnabled());
    expect(screen.queryByRole('alert')).toBeNull();
    expect(pageText()).toContain('42,50 zł');
  });

  it('announces that a retry is loading', async () => {
    const api = reportsBackend(server);
    api.failure = 'boom';
    render(<Main />);
    await screen.findByRole('alert');

    api.failure = null;
    server.use(http.get('/api/expenses/', () => new Promise<never>(() => {})));
    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    await screen.findByText('Ładowanie danych');
    screen.getByText('Łączne wydatki');
    expect(
      screen.queryByRole('heading', { name: 'Brak wydatków w tym miesiącu' }),
    ).toBeNull();
    expect(pageText()).not.toContain('zł');
    expect(csvButton()).toBeDisabled();
    expect(fullButton()).toBeDisabled();
  });
});

describe('load failure without a message', () => {
  it('shows the error with retry when the failure has no message', async () => {
    reportsBackend(server);
    server.use(
      http.get('/api/expenses/', () =>
        HttpResponse.json({ code: 500, type: 'internal-server' }),
      ),
    );
    render(<Main />);

    expect(
      await screen.findByText('Serwer nie podał przyczyny błędu.'),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
  });
});
