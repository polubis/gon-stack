import { act, render, renderHook, waitFor } from '@testing-library/react';
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  setUnreadSummary,
  useUnreadSummary,
} from '@/shared/auth/presentation/unread-summary';
import { UnreadSync } from '../presentation/unread-sync';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  setUnreadSummary(0);
});
afterAll(() => server.close());

const notification = (id: string, read: boolean) => ({
  id,
  kind: 'other',
  title: 'Info',
  body: '',
  createdAt: '2026-10-12T10:00:00.000Z',
  read,
  payload: null,
});

const mountApp = async () => {
  const root = createRootRoute({ component: UnreadSync });
  const page = createRoute({
    getParentRoute: () => root,
    path: '$',
    component: () => null,
  });
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ['/app/finance/'] }),
    trailingSlash: 'always',
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return router;
};

describe('unread badge sync', () => {
  it('publishes the unread total to the account area', async () => {
    server.use(
      http.get('/api/notifications/', () =>
        HttpResponse.json({
          code: 200,
          data: [notification('n-1', false), notification('n-2', true)],
          nextCursor: null,
          unread: 1,
        }),
      ),
    );
    const badge = renderHook(() => useUnreadSummary());

    await mountApp();

    await waitFor(() => expect(badge.result.current).toBe(1));
  });

  it('refreshes the total after every view change', async () => {
    let unread = 1;
    server.use(
      http.get('/api/notifications/', () =>
        HttpResponse.json({
          code: 200,
          data: [],
          nextCursor: null,
          unread,
        }),
      ),
    );
    const badge = renderHook(() => useUnreadSummary());
    const router = await mountApp();
    await waitFor(() => expect(badge.result.current).toBe(1));

    unread = 4;
    await act(() => router.navigate({ to: '/app/time/' }));

    await waitFor(() => expect(badge.result.current).toBe(4));
  });

  it('shows no unread badge when everything is read', async () => {
    setUnreadSummary(5);
    server.use(
      http.get('/api/notifications/', () =>
        HttpResponse.json({
          code: 200,
          data: [notification('n-1', true)],
          nextCursor: null,
          unread: 0,
        }),
      ),
    );
    const badge = renderHook(() => useUnreadSummary());

    await mountApp();

    await waitFor(() => expect(badge.result.current).toBe(0));
  });

  it('shows no unread badge when the refresh fails', async () => {
    let requests = 0;
    server.use(
      http.get('/api/notifications/', () => {
        requests += 1;
        return HttpResponse.json({ code: 500, message: 'boom' });
      }),
    );
    const badge = renderHook(() => useUnreadSummary());

    await mountApp();

    await waitFor(() => expect(requests).toBeGreaterThan(0));
    expect(badge.result.current).toBe(0);
  });
});
