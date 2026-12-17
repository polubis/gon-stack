import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { item, server, setup } from './access-tokens-backend';

describe('access token management', () => {
  it('keeps the token active until the pause is confirmed', async () => {
    const { user } = await setup([item()]);

    await user.click(
      screen.getByRole('button', { name: 'Wstrzymaj token Claude Desktop' }),
    );

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Aktywny')).toBeInTheDocument();
  });

  it('pauses a token after confirmation', async () => {
    const { user } = await setup([item()]);
    await user.click(
      screen.getByRole('button', { name: 'Wstrzymaj token Claude Desktop' }),
    );
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: 'Wstrzymaj' }));

    expect(screen.getByText('Wstrzymany')).toBeInTheDocument();
  });

  it('resumes a paused token without confirmation', async () => {
    const { user } = await setup([item({ status: 'revoked' })]);

    await user.click(
      screen.getByRole('button', { name: 'Wznów token Claude Desktop' }),
    );

    expect(screen.getByText('Aktywny')).toBeInTheDocument();
  });

  it('keeps the token active and explains when pausing fails', async () => {
    const { user } = await setup([item()]);
    server.use(
      http.post('/api/mcp-tokens/:id/revoke/', () =>
        HttpResponse.json({
          code: 500,
          type: 'internal-server',
          message: 'no',
        }),
      ),
    );

    await user.click(
      screen.getByRole('button', { name: 'Wstrzymaj token Claude Desktop' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Wstrzymaj' }));

    expect(
      await screen.findByText('ACCESS_TOKEN_PAUSE_FAILED'),
    ).toBeInTheDocument();
    expect(screen.getByText('Aktywny')).toBeInTheDocument();
  });

  it('keeps the token paused and explains when resuming fails', async () => {
    const { user } = await setup([item({ status: 'revoked' })]);
    server.use(
      http.post('/api/mcp-tokens/:id/resume/', () =>
        HttpResponse.json({
          code: 500,
          type: 'internal-server',
          message: 'no',
        }),
      ),
    );

    await user.click(
      screen.getByRole('button', { name: 'Wznów token Claude Desktop' }),
    );

    expect(
      await screen.findByText('ACCESS_TOKEN_RESUME_FAILED'),
    ).toBeInTheDocument();
    expect(screen.getByText('Wstrzymany')).toBeInTheDocument();
  });

  it('keeps the token active when the pause confirmation is dismissed with Escape', async () => {
    const { user } = await setup([item()]);
    await user.click(
      screen.getByRole('button', { name: 'Wstrzymaj token Claude Desktop' }),
    );
    await screen.findByRole('dialog');

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Aktywny')).toBeInTheDocument();
  });

  it('keeps the token when the confirmation is cancelled', async () => {
    const { user } = await setup([item()]);

    await user.click(
      screen.getByRole('button', { name: 'Usuń token Claude Desktop' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Anuluj' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Claude Desktop')).toBeInTheDocument();
  });

  it('deletes a token after confirmation', async () => {
    const { user } = await setup([item()]);

    await user.click(
      screen.getByRole('button', { name: 'Usuń token Claude Desktop' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Usuń' }));

    expect(screen.queryByText('Claude Desktop')).not.toBeInTheDocument();
    expect(screen.getByText('Nie masz jeszcze tokenów')).toBeInTheDocument();
  });

  it('lets a deleted token leave the list before it disappears', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    try {
      const { user } = await setup([item()]);

      await user.click(
        screen.getByRole('button', { name: 'Usuń token Claude Desktop' }),
      );
      const dialog = await screen.findByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: 'Usuń' }));

      expect(
        screen.queryByRole('button', { name: 'Usuń token Claude Desktop' }),
      ).not.toBeInTheDocument();
      expect(
        await screen.findByText('Nie masz jeszcze tokenów'),
      ).toBeInTheDocument();
      expect(screen.queryByText('Claude Desktop')).not.toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('restores the token and explains when deleting fails', async () => {
    const { user } = await setup([item()]);
    server.use(
      http.delete('/api/mcp-tokens/:id/', () =>
        HttpResponse.json({
          code: 500,
          type: 'internal-server',
          message: 'no',
        }),
      ),
    );

    await user.click(
      screen.getByRole('button', { name: 'Usuń token Claude Desktop' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Usuń' }));

    expect(
      await screen.findByText('Nie udało się usunąć tokenu'),
    ).toBeInTheDocument();
    expect(screen.getByText('Claude Desktop')).toBeInTheDocument();
  });
});
