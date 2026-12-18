import { fireEvent, screen, waitFor } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const CATEGORY = {
  id: 'c-1',
  name: 'Spożywcze',
  icon: 'cart',
  color: '#0a0',
};
export const OTHER = {
  id: 'c-2',
  name: 'Rozrywka',
  icon: 'film',
  color: '#a0a',
};
export const DRAFT = {
  merchant: 'Biedronka',
  date: '2025-04-10T10:00:00.000Z',
  amount: 42.5,
  paymentMethod: 'Karta',
  items: [
    {
      name: 'Chleb',
      unitPrice: 42.5,
      quantity: 1,
      discount: 0,
      category: { status: 'unknown', suggestion: null },
    },
  ],
};

export const server = setupServer();

type Written = { url: string; body: Record<string, unknown> };

/** Backend with the given categories; every write is recorded and accepted. */
export const mockBackend = (categories: object[] = [CATEGORY]) => {
  const written: Written[] = [];
  server.use(
    http.get('/api/categories/', () =>
      HttpResponse.json({ code: 200, data: categories }),
    ),
    http.post('/api/expenses/', async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      written.push({ url: '/api/expenses/', body });
      return HttpResponse.json({ code: 201, data: body });
    }),
    http.post('/api/recurring/', async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      written.push({ url: '/api/recurring/', body });
      return HttpResponse.json({ code: 201, data: body });
    }),
  );
  return written;
};

export const mockScan = () =>
  server.use(
    http.post('/api/receipts/scan/', () =>
      HttpResponse.json({ code: 200, data: DRAFT }),
    ),
  );

/** Closes the product popup and waits until the form is reachable again. */
export const closeProduct = async (
  user: ReturnType<typeof userEvent.setup>,
) => {
  await user.click(screen.getByRole('button', { name: 'Gotowe' }));
  await waitFor(() =>
    expect(screen.queryByLabelText('Nazwa produktu')).not.toBeInTheDocument(),
  );
};

export const photo = (type = 'image/jpeg', bytes = 8) =>
  new File([new Uint8Array(bytes)], 'receipt.jpg', { type });

/** Local `YYYY-MM-DDTHH:mm`, the value a `datetime-local` input takes. */
export const localInput = (date: Date) =>
  [
    [date.getFullYear(), date.getMonth() + 1, date.getDate()],
    [date.getHours(), date.getMinutes()],
  ]
    .map((part) => part.map((n) => String(n).padStart(2, '0')))
    .map((part, i) => part.join(i === 0 ? '-' : ':'))
    .join('T');

export const setDate = (value: string) =>
  fireEvent.change(screen.getByLabelText('Data i godzina'), {
    target: { value },
  });
