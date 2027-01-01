import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  RouterProvider,
  createBrowserHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { navigateTo, registerNavigator } from '@/shared/router/navigation';
import { APP_ROUTER } from '@/shared/router/routes';
import { Main as Editor } from '../presentation/editor';
import { Main as List } from '../presentation/main';
import { Main as Shell } from '../presentation/shell';

export type Stored = {
  id: string;
  name: string;
  icon: string;
  color: string;
};

export const FOOD: Stored = {
  id: 'c-1',
  name: 'Food',
  icon: 'cart',
  color: '#0f7a4f',
};

export const TRAVEL: Stored = {
  id: 'c-2',
  name: 'Travel',
  icon: 'plane',
  color: '#2563eb',
};

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

export const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  registerNavigator(null);
  document.removeEventListener('click', followLinks);
});
afterAll(() => server.close());

/** What the app shell does for plain in-app anchors. */
const followLinks = (event: MouseEvent) => {
  const anchor = (event.target as Element).closest('a');
  if (!anchor || event.defaultPrevented) return;
  event.preventDefault();
  navigateTo(anchor.getAttribute('href')!);
};

/** In-memory stand-in for the category endpoints. */
export const stubApi = (initial: Stored[] = [FOOD, TRAVEL]) => {
  let categories = [...initial];
  const failing = new Set<Method>();
  const inUse = new Set<string>();
  let gate: Promise<void> = Promise.resolve();
  let stale = false;

  const failure = (code = 500, message = 'Błąd serwera') =>
    HttpResponse.json({ code, message });

  server.use(
    http.get('/api/categories/', async () => {
      const read = categories;
      await gate;
      return failing.has('GET')
        ? failure()
        : HttpResponse.json({ code: 200, data: stale ? read : categories });
    }),
    http.post('/api/categories/', async ({ request }) => {
      const next = (await request.json()) as Stored;
      if (failing.has('POST')) return failure();
      categories = [...categories, next];
      return HttpResponse.json({ code: 201, data: next });
    }),
    http.put('/api/categories/:id/', async ({ request }) => {
      const next = (await request.json()) as Stored;
      if (failing.has('PUT')) return failure();
      categories = categories.map((c) => (c.id === next.id ? next : c));
      return HttpResponse.json({ code: 200, data: next });
    }),
    http.delete('/api/categories/:id/', ({ params }) => {
      if (failing.has('DELETE')) return failure();
      if (inUse.has(String(params.id)))
        return failure(409, 'Kategoria ma wydatki');
      categories = categories.filter((c) => c.id !== params.id);
      return HttpResponse.json({ code: 200, data: null });
    }),
  );

  return {
    /** What a reload would return. */
    stored: () => categories,
    /** A change made on another device. */
    replaceStored: (next: Stored[]) => {
      categories = next;
    },
    fail: (method: Method) => failing.add(method),
    recover: () => failing.clear(),
    markInUse: (id: string) => inUse.add(id),
    /**
     * Holds the list response until the returned function is called. A `stale`
     * one answers with the list as it was when asked.
     */
    holdList: (options: { stale?: boolean } = {}) => {
      stale = options.stale ?? false;
      let release = () => {};
      gate = new Promise((resolve) => {
        release = resolve;
      });
      return release;
    },
  };
};

/** The category screens behind their real layout route, at `path`. */
export const openScreen = async (
  path: string = APP_ROUTER.categories(),
  api = stubApi(),
) => {
  window.history.replaceState(null, '', path);
  const root = createRootRoute({ component: Shell });
  const page = (url: string, component: () => ReactNode) =>
    createRoute({ getParentRoute: () => root, path: url, component });
  const history = createBrowserHistory();
  const router = createRouter({
    routeTree: root.addChildren([
      page(APP_ROUTER.categories(), List),
      page(APP_ROUTER.categoryNew(), Editor),
      page('/app/categories/edit/', Editor),
    ]),
    history,
    trailingSlash: 'always',
  });
  registerNavigator({
    push: (to, state) => {
      history.push(to, state);
      history.flush();
    },
    replace: (to, state) => {
      history.replace(to, state);
      history.flush();
    },
  });
  document.addEventListener('click', followLinks);
  await router.load();
  const user = userEvent.setup();
  render(<RouterProvider router={router} />);
  return { user, api };
};

export const rowNames = (): string[] =>
  screen
    .queryAllByRole('link', { name: /^Edytuj kategorię / })
    .map((link) =>
      link.getAttribute('aria-label')!.replace('Edytuj kategorię ', ''),
    );

export const findRow = (name: string) =>
  screen.findByRole('link', { name: `Edytuj kategorię ${name}` });
