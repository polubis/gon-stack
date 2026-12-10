import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { Main } from '../presentation/main';

const EXPENSE = {
  id: 'e-1',
  merchant: 'Shop',
  date: '2025-04-02T10:00:00Z',
  amount: 10,
  categoryId: 'c-1',
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
};

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const stubApi = (ok: boolean, expenses: unknown[] = [EXPENSE]) =>
  server.use(
    http.get('/api/categories/', () =>
      HttpResponse.json(
        ok ? { code: 200, data: [] } : { code: 500, message: 'boom' },
      ),
    ),
    http.get('/api/expenses/', () =>
      HttpResponse.json(
        ok ? { code: 200, data: expenses } : { code: 500, message: 'boom' },
      ),
    ),
  );

describe('data export page', () => {
  it('describes each format and counts the expenses to export', async () => {
    stubApi(true);
    render(<Main />);

    expect(await screen.findByText(/Format \(1 wydatek\)/)).toBeTruthy();
    expect(
      screen.getByRole('radio', { name: /csv.*arkusza kalkulacyjnego/i }),
    ).toBeTruthy();
    expect(
      screen.getByRole('radio', { name: /pdf.*druku i archiwum/i }),
    ).toBeTruthy();
  });

  it('enables export once data loaded and confirms the download', async () => {
    stubApi(true);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    render(<Main />);
    const run = await screen.findByRole('button', { name: 'Eksportuj' });

    await userEvent.click(run);

    expect(await screen.findByText(/Plik został pobrany/)).toBeTruthy();
  });

  it('shows a retryable error toast when the file cannot be created', async () => {
    stubApi(true);
    URL.createObjectURL = vi.fn(() => {
      throw new Error('disk full');
    });
    URL.revokeObjectURL = vi.fn();
    render(<Main />);

    await userEvent.click(
      await screen.findByRole('button', { name: 'Eksportuj' }),
    );

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('DATA_EXPORT_DOWNLOAD')).toBeTruthy();
    expect(screen.queryByText(/Plik został pobrany/)).toBeNull();

    URL.createObjectURL = vi.fn(() => 'blob:x');
    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(await screen.findByText(/Plik został pobrany/)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a retryable error when data cannot be loaded', async () => {
    stubApi(false);
    render(<Main />);

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('DATA_EXPORT_LOAD')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Eksportuj' })).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('shows an empty state and blocks export when there are no expenses', async () => {
    stubApi(true, []);
    render(<Main />);

    expect(await screen.findByText('Brak danych do eksportu')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Eksportuj' })).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('recovers after retrying a failed load', async () => {
    stubApi(false);
    render(<Main />);
    await screen.findByRole('alert');

    stubApi(true);
    await userEvent.click(
      screen.getByRole('button', { name: /ponów|spróbuj/i }),
    );

    expect(
      await screen.findByRole('button', { name: 'Eksportuj' }),
    ).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the server message when loading fails', async () => {
    stubApi(false);
    render(<Main />);

    expect(await screen.findByText('boom')).toBeTruthy();
  });

  it('downloads the chosen format with the loaded expenses', async () => {
    stubApi(true);
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob | MediaSource) => {
      blobs.push(b as Blob);
      return 'blob:x';
    });
    URL.revokeObjectURL = vi.fn();
    render(<Main />);
    const run = await screen.findByRole('button', { name: 'Eksportuj' });

    await userEvent.click(screen.getByRole('radio', { name: /pdf/i }));
    await userEvent.click(run);

    await screen.findByText(/Plik został pobrany/);
    expect(blobs).toHaveLength(1);
    expect(await blobs[0].text()).toContain('Shop');
    expect(blobs[0].type).toContain('text/plain');
  });

  it('hides the confirmation after switching the format', async () => {
    stubApi(true);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    render(<Main />);
    const run = await screen.findByRole('button', { name: 'Eksportuj' });
    await userEvent.click(run);
    await screen.findByText(/Plik został pobrany/);

    await userEvent.click(screen.getByRole('radio', { name: /pdf/i }));

    expect(screen.queryByText(/Plik został pobrany/)).toBeNull();
  });

  it('offers csv selected by default', async () => {
    stubApi(true);
    render(<Main />);

    expect(
      ((await screen.findByRole('radio', { name: /csv/i })) as HTMLInputElement)
        .checked,
    ).toBe(true);
  });

  it('shows a loading placeholder instead of formats and export button until data arrives', async () => {
    stubApi(true);
    render(<Main />);

    expect(
      screen.getByRole('status', { name: 'Wczytywanie danych do eksportu' }),
    ).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Eksportuj' })).toBeNull();

    expect(await screen.findByRole('radio', { name: /csv/i })).toBeTruthy();
    expect(
      screen.queryByRole('status', { name: 'Wczytywanie danych do eksportu' }),
    ).toBeNull();
  });

  it('keeps an empty confirmation slot until the file is downloaded', async () => {
    stubApi(true);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    render(<Main />);
    const run = await screen.findByRole('button', { name: 'Eksportuj' });

    const slot = () => screen.getAllByRole('status').at(-1);
    expect(slot()?.textContent).toBe('');

    await userEvent.click(run);

    expect(slot()?.textContent).toContain('Plik został pobrany');
  });
});
