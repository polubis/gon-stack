import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import {
  item,
  manyTokens,
  SECRET,
  server,
  setup,
} from './access-tokens-backend';
import { Main } from '../presentation/main';

describe('access tokens list', () => {
  it('invites to generate the first token when there are none', async () => {
    await setup([]);

    expect(screen.getByText('Nie masz jeszcze tokenów')).toBeInTheDocument();
  });

  it('offers a single generate control while the list is empty', async () => {
    await setup([]);

    expect(screen.getAllByRole('button', { name: /Generuj/ })).toHaveLength(1);
  });

  it('offers a generate control in the header once a token exists', async () => {
    await setup([item({ id: 'token-1', name: 'Claude' })]);

    expect(screen.getAllByRole('button', { name: /Generuj/ })).toHaveLength(1);
    expect(screen.queryByText('Nie masz jeszcze tokenów')).toBeNull();
  });

  it('lists a token by its masked form only', async () => {
    await setup([item()]);

    expect(screen.getByText('Claude Desktop')).toBeInTheDocument();
    expect(screen.getByText('parka_mcp_Zq8x…Yb6k')).toBeInTheDocument();
    expect(screen.getByText('Aktywny')).toBeInTheDocument();
    expect(screen.getByText('Nigdy')).toBeInTheDocument();
    expect(screen.queryByText(SECRET)).not.toBeInTheDocument();
  });

  it('offers resume but no pause for a paused token', async () => {
    await setup([item({ status: 'revoked' })]);

    expect(screen.getByText('Wstrzymany')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Wstrzymaj token/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Wznów token/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Usuń token/ }),
    ).toBeInTheDocument();
  });

  it('marks an expired token', async () => {
    await setup([item({ status: 'expired' })]);

    expect(screen.getByText('Wygasł')).toBeInTheDocument();
  });

  it('shows when a token expires, expired or never does', async () => {
    await setup([
      item({ id: 'a', name: 'Soon', expiresAt: '2026-12-01T10:00:00.000Z' }),
      item({
        id: 'b',
        name: 'Old',
        status: 'expired',
        expiresAt: '2026-10-01T10:00:00.000Z',
      }),
      item({ id: 'c', name: 'Forever', ttlDays: null, expiresAt: null }),
    ]);

    const rows = within(
      screen.getByRole('list', { name: 'Tokeny' }),
    ).getAllByRole('listitem');
    expect(within(rows[0]!).getByText(/^Wygasa /)).toBeInTheDocument();
    expect(within(rows[1]!).getByText(/^Wygasł /)).toBeInTheDocument();
    expect(within(rows[2]!).getByText('Bez wygaśnięcia')).toBeInTheDocument();
  });

  it('shows when a token was last used instead of never', async () => {
    await setup([item({ lastUsedAt: '2026-11-20T09:30:00.000Z' })]);

    expect(screen.queryByText('Nigdy')).not.toBeInTheDocument();
  });

  it('lets one more token be generated below the limit', async () => {
    await setup(manyTokens(9));

    expect(screen.getAllByRole('button', { name: /Generuj/ })[0]).toBeEnabled();
    expect(screen.queryByText(/Limit 10 tokenów/)).not.toBeInTheDocument();
  });

  it('blocks generating at the token limit and says why', async () => {
    await setup(manyTokens(10));

    expect(
      screen.getAllByRole('button', { name: /Generuj/ })[0],
    ).toBeDisabled();
    expect(
      screen.getByText('Limit 10 tokenów. Usuń nieużywany, aby dodać nowy.'),
    ).toBeInTheDocument();
  });

  it('explains a failed load and offers a retry', async () => {
    server.use(
      http.get('/api/mcp-tokens/', () =>
        HttpResponse.json({
          code: 500,
          type: 'internal-server',
          message: 'db',
        }),
      ),
    );
    render(<Main />);

    expect(
      await screen.findByText('Nie udało się wczytać tokenów'),
    ).toBeInTheDocument();
    expect(screen.getByText('ACCESS_TOKENS_LOAD')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeInTheDocument();
  });

  it('shows loading, not the empty list, while a failed load is retried', async () => {
    let attempt = 0;
    server.use(
      http.get('/api/mcp-tokens/', async () => {
        if (++attempt > 1) await delay('infinite');
        return HttpResponse.json({
          code: 500,
          type: 'internal-server',
          message: 'db',
        });
      }),
    );
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(screen.getByRole('status')).toHaveTextContent('Ładowanie danych');
    expect(screen.queryByText('Nie masz jeszcze tokenów')).toBeNull();
  });
});

describe('load failure without a message', () => {
  it('shows the error with retry when the failure has no message', async () => {
    server.use(
      http.get('/api/mcp-tokens/', () =>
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
