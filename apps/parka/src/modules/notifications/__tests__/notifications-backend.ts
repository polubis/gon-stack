import { act, screen } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';

const CREATED_AT = new Date().toISOString();

export const expense = (merchant: string, amount: number) => ({
  merchant,
  amount,
  date: '2026-10-12T10:00:00.000Z',
  category: 'Spożywcze',
  paymentMethod: 'Karta',
  isBill: false,
});

export const updated = (id = 'n-1', read = false) => ({
  id,
  kind: 'expense-updated',
  title: 'Zmieniono wydatek',
  body: 'Lidl',
  createdAt: CREATED_AT,
  read,
  payload: {
    before: expense('Biedronka', 45.2),
    after: expense('Lidl', 50),
  },
});

export const created = (id = 'n-2', read = false) => ({
  id,
  kind: 'category-created',
  title: 'Dodano kategorię',
  body: 'Kawa',
  createdAt: CREATED_AT,
  read,
  payload: { category: { name: 'Kawa', icon: 'coffee', color: '#aabbcc' } },
});

export const unfinished = (id = 'n-3') => ({
  id,
  kind: 'time-day-unfinished',
  title: 'Dzień się kończy, a zadania czekają',
  body: 'Niezrobione zadania: 3',
  createdAt: CREATED_AT,
  read: false,
  payload: {
    day: '2026-10-20',
    tasks: [
      { title: 'Siłownia', at: '18:00' },
      { title: 'Zakupy', at: null },
      { title: 'Bank', at: '16:30' },
    ],
    totalOpen: 5,
  },
});

export type Item =
  | ReturnType<typeof updated>
  | ReturnType<typeof created>
  | ReturnType<typeof unfinished>;
export type Page = {
  code: 200;
  data: Item[];
  nextCursor: string | null;
  unread: number;
};

export const page = (data: Item[], patch: Partial<Page> = {}): Page => ({
  code: 200,
  data,
  nextCursor: null,
  unread: data.filter((n) => !n.read).length,
  ...patch,
});

const server = setupServer();

/** Call once at the top of a test file: msw lifecycle for the notifications API. */
export const mockNotificationsBackend = () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => {
    server.resetHandlers();
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/');
  });
  afterAll(() => server.close());
};

type Reply = object | (() => object | Promise<object>);

/** Answers lists by cursor (`first` when none) and every PUT with `write`. */
export const stubApi = ({
  pages,
  write = { code: 200, ok: true },
}: {
  pages: Record<string, Reply>;
  write?: object;
}) => {
  const calls: { method: string; url: string; body?: unknown }[] = [];
  server.use(
    http.all('/api/*', async ({ request }) => {
      const { pathname, searchParams, search } = new URL(request.url);
      const body =
        request.method === 'DELETE' ? await request.json() : undefined;
      calls.push({ method: request.method, url: pathname + search, body });
      if (request.method === 'PUT' || request.method === 'DELETE')
        return HttpResponse.json(write);
      const reply = pages[searchParams.get('cursor') ?? 'first']!;
      return HttpResponse.json(
        typeof reply === 'function' ? await reply() : reply,
      );
    }),
  );
  return calls;
};

/** Lets a test play the browser: report the sentinel as scrolled into view. */
export const stubObserver = () => {
  const callbacks: IntersectionObserverCallback[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        callbacks.push(callback);
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  return () =>
    act(() => {
      callbacks.at(-1)?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
};

export const rows = () => screen.getAllByRole('listitem');

export const three = () =>
  page([updated('n-1'), updated('n-2'), created('n-3', true)]);

export const startSelecting = async (
  user: ReturnType<typeof userEvent.setup>,
) => {
  await screen.findAllByText('Zmieniono wydatek');
  await user.click(screen.getByRole('button', { name: 'Zaznacz' }));
};

export const failure = { code: 500, type: 'internal-server', message: 'boom' };
