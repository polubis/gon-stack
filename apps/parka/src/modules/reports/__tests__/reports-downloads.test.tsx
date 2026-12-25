import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
import { captureDownloads } from '@/__tests__/capture-downloads';
import { Main } from '../presentation/main';
import { expense, reportsBackend, TODAY } from './reports-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(TODAY);
});
afterEach(() => {
  server.resetHandlers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
afterAll(() => server.close());

const download = async (button: string) => {
  const downloads = captureDownloads();
  render(<Main />);
  const run = screen.getByRole('button', { name: button });
  await waitFor(() => expect(run).toBeEnabled());

  await userEvent.click(run);

  expect(downloads.saved).toHaveLength(1);
  const [{ name, blob }] = downloads.saved;
  return { name, type: blob.type, text: await blob.text() };
};

describe('report downloads', () => {
  it('downloads this month as CSV, newest first', async () => {
    reportsBackend(server);

    const file = await download('Pobierz CSV');

    expect(file.name).toBe('parka-raport-2025-04.csv');
    expect(file.type).toBe('text/csv;charset=utf-8');
    expect(file.text.split('\n')).toEqual([
      'Data;Sklep;Kategoria;Kwota;Typ',
      '12.04.2025;Castorama;Dom;30.00;Rachunek',
      '10.04.2025;Biedronka;Spożywcze;12.50;Zakup',
    ]);
  });

  it('labels a purchase split across categories as mixed', async () => {
    const api = reportsBackend(server);
    api.expenses = [
      expense('e-1', 'Auchan', 20, {
        categoryId: null,
        items: [{ categoryId: 'c-1' }, { categoryId: 'c-2' }],
      }),
    ];

    const file = await download('Pobierz CSV');

    expect(file.text).toContain('Auchan;Wiele kategorii;20.00;Zakup');
  });

  it.each(['Pobierz CSV', 'Pobierz pełny raport'])(
    'keeps a hostile shop name in one harmless cell: %s',
    async (button) => {
      const api = reportsBackend(server);
      api.expenses = [expense('e-1', '=1+1;"x"\nnext', 20)];

      const file = await download(button);

      expect(file.text).toContain(';"\'=1+1;""x""\nnext";');
    },
  );

  it('downloads a full report with the summary above the rows', async () => {
    reportsBackend(server);

    const file = await download('Pobierz pełny raport');

    expect(file.name).toBe('parka-raport-2025-04.txt');
    expect(file.type).toBe('text/plain;charset=utf-8');
    expect(file.text.replace(/\u00a0/g, ' ').split('\n')).toEqual([
      'Parka — raport kwiecień 2025',
      'Łączne wydatki: 42,50 zł',
      'Liczba kategorii: 2',
      'Transakcje cykliczne: 3',
      '',
      'Data;Sklep;Kategoria;Kwota;Typ',
      '12.04.2025;Castorama;Dom;30.00;Rachunek',
      '10.04.2025;Biedronka;Spożywcze;12.50;Zakup',
    ]);
  });
});
