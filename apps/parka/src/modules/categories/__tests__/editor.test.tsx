import { useEffect } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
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
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { registerNavigator } from '@/shared/router/navigation';
import { Provider, useContext } from '../presentation/context';
import { Main } from '../presentation/editor';

const FOOD = { id: 'c-1', name: 'Food', icon: 'cart', color: '#0f7a4f' };
const TRAVEL = { id: 'c-2', name: 'Travel', icon: 'plane', color: '#2563eb' };

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  registerNavigator(null);
});
afterAll(() => server.close());

const Loader = () => {
  const { load } = useContext();
  useEffect(() => load(), [load]);
  return null;
};

type Written = { method: string; body: Record<string, unknown> | null };

const setup = async (path: string) => {
  window.history.replaceState(null, '', path);
  const push = vi.fn();
  // Leaving the editor is recorded; modal URL steps behave like the browser.
  registerNavigator({
    push: (to, state) => {
      if (to.startsWith(window.location.pathname)) {
        window.history.pushState(state ?? null, '', to);
        return;
      }
      push(to);
    },
    replace: (to, state) => window.history.replaceState(state ?? null, '', to),
  });
  const written: Written[] = [];
  const record =
    (method: string) =>
    async ({ request }: { request: Request }) => {
      const body = method === 'DELETE' ? null : await request.json();
      written.push({ method, body: body as Written['body'] });
      return HttpResponse.json({ code: 200, data: body });
    };
  server.use(
    http.get('/api/categories/', () =>
      HttpResponse.json({ code: 200, data: [FOOD, TRAVEL] }),
    ),
    http.post('/api/categories/', record('POST')),
    http.put('/api/categories/:id/', record('PUT')),
    http.delete('/api/categories/:id/', record('DELETE')),
  );
  const root = createRootRoute({
    component: () => (
      <Provider>
        <Loader />
        <Main />
      </Provider>
    ),
  });
  const page = createRoute({
    getParentRoute: () => root,
    path: '$',
    component: () => null,
  });
  const router = createRouter({
    routeTree: root.addChildren([page]),
    trailingSlash: 'always',
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return { push, written };
};

describe('new category form', () => {
  it('creates the category and returns to the list', async () => {
    const { push, written } = await setup('/app/categories/new/');

    await userEvent.type(
      screen.getByRole('textbox', { name: /Nazwa/ }),
      'Kultura',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Dodaj kategorię' }),
    );

    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]?.body).toMatchObject({ name: 'Kultura' });
    expect(push).toHaveBeenCalledWith('/app/categories/');
  });

  it('asks for a name instead of saving an empty one', async () => {
    const { push, written } = await setup('/app/categories/new/');

    await userEvent.click(
      screen.getByRole('button', { name: 'Dodaj kategorię' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Podaj nazwę kategorii.',
    );
    expect(written).toHaveLength(0);
    expect(push).not.toHaveBeenCalled();
  });

  it('refuses a name that another category already has', async () => {
    const { written } = await setup('/app/categories/new/');
    await screen.findByRole('textbox', { name: /Nazwa/ });
    await waitFor(() => expect(written).toHaveLength(0));

    await userEvent.type(
      screen.getByRole('textbox', { name: /Nazwa/ }),
      'Food',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Dodaj kategorię' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Kategoria o takiej nazwie już istnieje.',
    );
    expect(written).toHaveLength(0);
  });

  it('does not offer deletion for a category that does not exist yet', async () => {
    await setup('/app/categories/new/');

    expect(screen.queryByRole('button', { name: /Usuń kategorię/ })).toBeNull();
  });
});

describe('edit category form', () => {
  it('shows a skeleton-free form filled with the stored category', async () => {
    await setup('/app/categories/edit/?id=c-1');

    expect(
      await screen.findByRole('heading', { name: 'Edytuj: Food' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Nazwa/ })).toHaveValue('Food');
  });

  it('saves the renamed category and returns to the list', async () => {
    const { push, written } = await setup('/app/categories/edit/?id=c-1');
    const name = await screen.findByRole('textbox', { name: /Nazwa/ });

    await userEvent.clear(name);
    await userEvent.type(name, 'Jedzenie');
    await userEvent.click(
      screen.getByRole('button', { name: 'Zapisz zmiany' }),
    );

    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]).toMatchObject({
      method: 'PUT',
      body: { name: 'Jedzenie' },
    });
    expect(push).toHaveBeenCalledWith('/app/categories/');
  });

  it('allows saving under its own name', async () => {
    const { written } = await setup('/app/categories/edit/?id=c-1');
    await screen.findByRole('heading', { name: 'Edytuj: Food' });

    await userEvent.click(
      screen.getByRole('button', { name: 'Zapisz zmiany' }),
    );

    await waitFor(() => expect(written).toHaveLength(1));
  });

  it('deletes only after the confirmation', async () => {
    const { push, written } = await setup('/app/categories/edit/?id=c-1');
    await userEvent.click(
      await screen.findByRole('button', { name: /Usuń kategorię/ }),
    );

    expect(written).toHaveLength(0);
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Usuń' }));

    await waitFor(() =>
      expect(written).toEqual([{ method: 'DELETE', body: null }]),
    );
    expect(push).toHaveBeenCalledWith('/app/categories/');
  });

  it('explains when the category is gone and offers the list back', async () => {
    await setup('/app/categories/edit/?id=missing');

    expect(
      await screen.findByText('Nie znaleziono kategorii'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Wróć do listy/ })).toHaveAttribute(
      'href',
      '/app/categories/',
    );
  });
});
