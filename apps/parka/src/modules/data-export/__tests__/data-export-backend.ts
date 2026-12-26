import { http, HttpResponse } from 'msw';
import type { SetupServer } from 'msw/node';

export const category = (id: string, name: string) => ({
  id,
  name,
  icon: 'cart',
  color: 'green',
});

export const expense = (
  id: string,
  merchant: string,
  overrides: Partial<{
    date: string;
    amount: number;
    categoryId: string | null;
    paymentMethod: string;
    isBill: boolean;
  }> = {},
) => ({
  id,
  merchant,
  date: '2025-04-02T12:00:00.000Z',
  amount: 10,
  categoryId: 'c-1',
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
  ...overrides,
});

/** In-memory answers for the two lists the export reads; `failure` breaks it. */
export const exportBackend = (server: SetupServer) => {
  const data = {
    categories: [category('c-1', 'category.groceries')],
    expenses: [expense('e-1', 'Shop')],
    failure: null as string | null,
    /** Answer of the PDF endpoint; `null` sends a PDF. */
    pdfFailure: null as { status: number; message: string } | null,
  };
  const answer = (list: unknown[]) =>
    HttpResponse.json(
      data.failure
        ? { code: 500, message: data.failure }
        : { code: 200, data: list },
    );

  server.use(
    http.get('/api/categories/', () => answer(data.categories)),
    http.get('/api/expenses/', () => answer(data.expenses)),
    http.get('/api/data-export/pdf/', () => {
      if (data.pdfFailure) {
        const { status, message } = data.pdfFailure;
        return HttpResponse.json({ code: status, message }, { status });
      }
      return new HttpResponse('%PDF-1.7 test', {
        headers: { 'Content-Type': 'application/pdf' },
      });
    }),
  );

  return data;
};
