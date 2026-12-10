import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
import { Main } from '../presentation/shell';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const setup = async () => {
  const root = createRootRoute({ component: Main });
  const page = createRoute({
    getParentRoute: () => root,
    path: '$',
    component: () => <p>Widok kategorii</p>,
  });
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ['/app/categories/'] }),
    trailingSlash: 'always',
  });
  await router.load();
  render(<RouterProvider router={router} />);
};

describe('categories shell', () => {
  it('shows the nested view once the categories loaded', async () => {
    server.use(
      http.get('/api/categories/', () =>
        HttpResponse.json({ code: 200, data: [] }),
      ),
    );

    await setup();

    expect(await screen.findByText('Widok kategorii')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('replaces the nested view with an error that has a way back', async () => {
    server.use(
      http.get('/api/categories/', () =>
        HttpResponse.json({ code: 500, message: 'Brak połączenia' }),
      ),
    );

    await setup();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się wczytać kategorii');
    expect(alert).toHaveTextContent('Brak połączenia');
    expect(screen.getByRole('heading', { name: 'Kategorie' })).toBeVisible();
    expect(within(alert).getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      expect.stringContaining('/app/settings/'),
    );
    expect(screen.queryByText('Widok kategorii')).toBeNull();
  });

  it('brings the nested view back after a successful retry', async () => {
    let failing = true;
    server.use(
      http.get('/api/categories/', () => {
        return failing
          ? HttpResponse.json({ code: 500, message: 'boom' })
          : HttpResponse.json({ code: 200, data: [] });
      }),
    );
    await setup();
    await screen.findByRole('alert');
    failing = false;

    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(await screen.findByText('Widok kategorii')).toBeInTheDocument();
  });
});
