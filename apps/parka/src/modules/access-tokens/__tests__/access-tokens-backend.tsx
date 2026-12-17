import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { Main } from '../presentation/main';

export const SECRET = 'parka_mcp_Zq8xKd3mN7vB2wRt5yHjLp9cFgAs4EuXoI1QhVnYb6k';

export type Item = {
  id: string;
  name: string;
  hint: string;
  tail: string;
  status: 'active' | 'expired' | 'revoked';
  ttlDays: number | null;
  expiresAt: string | null;
  lastUsedAt: string | null;
  rotatedAt: string | null;
  createdAt: string;
};

export const item = (patch: Partial<Item> = {}): Item => ({
  id: '0b9a4a52-6a9c-4f3c-8f0e-1d6f1c7a0001',
  name: 'Claude Desktop',
  hint: 'Zq8x',
  tail: 'Yb6k',
  status: 'active',
  ttlDays: 30,
  expiresAt: '2026-11-23T10:00:00.000Z',
  lastUsedAt: null,
  rotatedAt: null,
  createdAt: '2026-10-24T10:00:00.000Z',
  ...patch,
});

export const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** In-memory stand-in for the token endpoints. */
const stubApi = (
  initial: Item[],
  overrides: { createStatus?: number } = {},
) => {
  let tokens = [...initial];
  const created: unknown[] = [];

  server.use(
    http.get('/api/mcp-tokens/', () =>
      HttpResponse.json({ code: 200, data: tokens }),
    ),
    http.post('/api/mcp-tokens/', async ({ request }) => {
      const body = (await request.json()) as { name: string; ttlDays: number };
      created.push(body);
      if (overrides.createStatus && overrides.createStatus !== 201)
        return HttpResponse.json({
          code: overrides.createStatus,
          type: 'internal-server',
          message: 'boom',
        });
      const next = item({
        id: '0b9a4a52-6a9c-4f3c-8f0e-1d6f1c7a0002',
        name: body.name,
        ttlDays: body.ttlDays,
      });
      tokens = [next, ...tokens];
      return HttpResponse.json({
        code: 201,
        data: { token: SECRET, item: next },
      });
    }),
    http.post('/api/mcp-tokens/:id/revoke/', ({ params }) => {
      tokens = tokens.map((t) =>
        t.id === params.id ? { ...t, status: 'revoked' as const } : t,
      );
      return HttpResponse.json({
        code: 200,
        data: tokens.find((t) => t.id === params.id),
      });
    }),
    http.post('/api/mcp-tokens/:id/resume/', ({ params }) => {
      tokens = tokens.map((t) =>
        t.id === params.id ? { ...t, status: 'active' as const } : t,
      );
      return HttpResponse.json({
        code: 200,
        data: tokens.find((t) => t.id === params.id),
      });
    }),
    http.post('/api/mcp-tokens/:id/extend/', async ({ params, request }) => {
      const { expiresAt } = (await request.json()) as { expiresAt: string };
      tokens = tokens.map((t) =>
        t.id === params.id ? { ...t, status: 'active' as const, expiresAt } : t,
      );
      return HttpResponse.json({
        code: 200,
        data: tokens.find((t) => t.id === params.id),
      });
    }),
    http.delete('/api/mcp-tokens/:id/', ({ params }) => {
      tokens = tokens.filter((t) => t.id !== params.id);
      return HttpResponse.json({ code: 200, ok: true });
    }),
  );

  return { created };
};

export const setup = async (initial: Item[], overrides = {}) => {
  const api = stubApi(initial, overrides);
  const user = userEvent.setup();
  render(<Main />);
  await waitFor(() =>
    expect(screen.queryByText('Serwer MCP')).toBeInTheDocument(),
  );
  return { user, ...api };
};

export const manyTokens = (count: number): Item[] =>
  Array.from({ length: count }, (_, i) =>
    item({ id: `token-${i}`, name: `Client ${i}` }),
  );

export const generate = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) => {
  await user.click(screen.getAllByRole('button', { name: /Generuj/ })[0]!);
  const dialog = await screen.findByRole('dialog', { name: 'Nowy token' });
  await user.type(within(dialog).getByRole('textbox', { name: 'Nazwa' }), name);
  await user.click(
    within(dialog).getByRole('button', { name: 'Generuj token' }),
  );
};
