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
import { captureDownloads } from '@/__tests__/capture-downloads';
import { Main } from '../presentation/main';
import { expense, exportBackend } from './data-export-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
afterAll(() => server.close());

const skeleton = () =>
  screen.queryByRole('status', { name: 'Wczytywanie danych do eksportu' });
const exportButton = () => screen.queryByRole('button', { name: 'Eksportuj' });
const radio = (name: RegExp) => screen.getByRole('radio', { name });

const open = async () => {
  render(<Main />);
  return screen.findByRole('button', { name: 'Eksportuj' });
};

describe('data export page', () => {
  it('shows a placeholder until data arrives', async () => {
    exportBackend(server);

    render(<Main />);

    expect(skeleton()).toBeInTheDocument();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(exportButton()).toBeNull();
    await screen.findByRole('radio', { name: /csv/i });
    expect(skeleton()).toBeNull();
  });

  it('leads back to privacy', () => {
    exportBackend(server);

    render(<Main />);

    screen.getByRole('heading', { name: 'Eksport danych' });
    expect(screen.getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/app/privacy/',
    );
  });

  it('describes each format and picks CSV first', async () => {
    exportBackend(server);

    await open();

    expect(radio(/csv.*arkusza kalkulacyjnego/i)).toBeChecked();
    expect(radio(/pdf.*druku i archiwum/i)).not.toBeChecked();
  });

  it.each([
    [1, 'Format (1 wydatek)'],
    [2, 'Format (2 wydatki)'],
    [4, 'Format (4 wydatki)'],
    [5, 'Format (5 wydatków)'],
    [12, 'Format (12 wydatków)'],
    [22, 'Format (22 wydatki)'],
  ])('counts %i expenses to export', async (count, legend) => {
    const api = exportBackend(server);
    api.expenses = Array.from({ length: count }, (_, i) =>
      expense(`e-${i}`, 'Shop'),
    );

    await open();

    screen.getByRole('group', { name: legend });
  });

  it('lets the format be picked with the keyboard', async () => {
    exportBackend(server);
    await open();

    await userEvent.tab();
    await userEvent.tab();
    expect(radio(/csv/i)).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');

    expect(radio(/pdf/i)).toBeChecked();
  });

  it('offers adding an expense when there is nothing to export', async () => {
    const api = exportBackend(server);
    api.expenses = [];

    render(<Main />);

    await screen.findByRole('heading', { name: 'Brak danych do eksportu' });
    expect(screen.getByRole('link', { name: 'Dodaj wydatek' })).toHaveAttribute(
      'href',
      '/app/',
    );
    expect(exportButton()).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
  });
});

describe('data export load failure', () => {
  it('shows the server reason with a code and no export controls', async () => {
    const api = exportBackend(server);
    api.failure = 'boom';

    render(<Main />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się wczytać danych do eksportu');
    expect(alert).toHaveTextContent('DATA_EXPORT_LOAD');
    expect(alert).toHaveTextContent('boom');
    expect(exportButton()).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByText('Brak danych do eksportu')).toBeNull();
  });

  it('recovers on retry', async () => {
    const api = exportBackend(server);
    api.failure = 'boom';
    render(<Main />);
    await screen.findByRole('alert');

    api.failure = null;
    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    await screen.findByRole('button', { name: 'Eksportuj' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('announces that a retry is loading', async () => {
    const api = exportBackend(server);
    api.failure = 'boom';
    render(<Main />);
    await screen.findByRole('alert');

    api.failure = null;
    server.use(http.get('/api/expenses/', () => new Promise<never>(() => {})));
    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    await screen.findByText('Ładowanie danych');
    expect(skeleton()).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Brak danych do eksportu' }),
    ).toBeNull();
    expect(screen.queryByRole('link', { name: 'Dodaj wydatek' })).toBeNull();
  });
});

describe('exporting the file', () => {
  it('saves a CSV of every expense and confirms it', async () => {
    const api = exportBackend(server);
    api.expenses = [
      expense('e-1', 'Shop', { amount: 12.5 }),
      expense('e-2', 'Market', { categoryId: null, paymentMethod: 'cash' }),
    ];
    const downloads = captureDownloads();
    const run = await open();

    await userEvent.click(run);

    await screen.findByText('Plik został pobrany.');
    const [file] = downloads.saved;
    expect(file.name).toBe('parka-dane.csv');
    expect((await file.blob.text()).split('\n')).toEqual([
      'Data;Sklep;Kategoria;Kwota;Metoda płatności',
      '02.04.2025;Shop;Spożywcze;12.50;card',
      '02.04.2025;Market;Wiele kategorii;10.00;cash',
    ]);
  });

  it('keeps a hostile shop name in one harmless cell', async () => {
    const api = exportBackend(server);
    api.expenses = [expense('e-1', '=1+1;"x"\nnext')];
    const downloads = captureDownloads();

    await userEvent.click(await open());

    await screen.findByText('Plik został pobrany.');
    const [file] = downloads.saved;
    expect(await file.blob.text()).toContain(';"\'=1+1;""x""\nnext";');
  });

  it('saves the PDF made by the server when PDF is picked', async () => {
    exportBackend(server);
    const downloads = captureDownloads();
    const run = await open();

    await userEvent.click(radio(/pdf/i));
    await userEvent.click(run);

    await screen.findByText('Plik został pobrany.');
    const [file] = downloads.saved;
    expect(file.name).toBe('parka-dane.pdf');
    expect(file.blob.type).toBe('application/pdf');
    expect(await file.blob.text()).toBe('%PDF-1.7 test');
  });

  it.each([
    [500, 'Internal Server Error', 'Internal Server Error'],
    [400, 'Too many rows', 'Pobierz dane w formacie CSV.'],
  ])(
    'saves nothing when the server answers %i for a PDF',
    async (status, message, shown) => {
      const api = exportBackend(server);
      api.pdfFailure = { status, message };
      const downloads = captureDownloads();
      const run = await open();

      await userEvent.click(radio(/pdf/i));
      await userEvent.click(run);

      const toast = await screen.findByRole('alert');
      expect(toast).toHaveTextContent('DATA_EXPORT_DOWNLOAD');
      expect(toast).toHaveTextContent(shown);
      expect(downloads.saved).toEqual([]);
    },
  );

  it('forgets a PDF still on its way after switching the format', async () => {
    exportBackend(server);
    server.use(
      http.get('/api/data-export/pdf/', () => new Promise<never>(() => {})),
    );
    const downloads = captureDownloads();
    const run = await open();
    await userEvent.click(radio(/pdf/i));
    await userEvent.click(run);
    expect(run).toHaveAttribute('aria-busy', 'true');

    await userEvent.click(radio(/csv/i));

    expect(run).toHaveAttribute('aria-busy', 'false');
    expect(downloads.saved).toEqual([]);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('announces the confirmation in a region that was already there', async () => {
    exportBackend(server);
    captureDownloads();
    const run = await open();
    const regions = screen.getAllByRole('status');
    expect(screen.queryByText('Plik został pobrany.')).toBeNull();

    await userEvent.click(run);

    expect(regions).toContain(screen.getByText('Plik został pobrany.'));
  });

  it('drops the confirmation after switching the format', async () => {
    exportBackend(server);
    captureDownloads();
    await userEvent.click(await open());

    await userEvent.click(radio(/pdf/i));

    expect(screen.queryByText('Plik został pobrany.')).toBeNull();
  });
});

describe('export that cannot be saved', () => {
  const failToSave = async (reason = 'disk full') => {
    exportBackend(server);
    const downloads = captureDownloads();
    downloads.breakWith(new Error(reason));
    await userEvent.click(await open());
    return downloads;
  };

  it('shows the reason with a code and no confirmation', async () => {
    await failToSave();

    const toast = screen.getByRole('alert');
    expect(toast).toHaveTextContent('Nie udało się pobrać pliku');
    expect(toast).toHaveTextContent('DATA_EXPORT_DOWNLOAD');
    expect(toast).toHaveTextContent('disk full');
    expect(screen.queryByText('Plik został pobrany.')).toBeNull();
  });

  it('suggests trying again when there is no reason', async () => {
    await failToSave('');

    expect(screen.getByRole('alert')).toHaveTextContent('Spróbuj ponownie.');
  });

  it('saves the file on retry from the toast', async () => {
    const downloads = await failToSave();

    downloads.breakWith(null);
    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(downloads.saved).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
    screen.getByText('Plik został pobrany.');
  });

  it('can be dismissed', async () => {
    await failToSave();

    await userEvent.click(screen.getByRole('button', { name: 'Zamknij' }));

    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('load failure without a message', () => {
  it('shows the error with retry when the failure has no message', async () => {
    server.use(
      http.get('/api/expenses/', () =>
        HttpResponse.json({ code: 500, type: 'internal-server' }),
      ),
    );
    server.use(
      http.get('/api/categories/', () =>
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
