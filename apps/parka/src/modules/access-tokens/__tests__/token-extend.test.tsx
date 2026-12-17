import { fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { item, server, setup } from './access-tokens-backend';

describe('access token extension', () => {
  it('offers extend for an active token with an expiry', async () => {
    await setup([item()]);

    expect(
      screen.getByRole('button', { name: 'Przedłuż token Claude Desktop' }),
    ).toBeInTheDocument();
  });

  it('offers extend for an expired token', async () => {
    await setup([item({ status: 'expired' })]);

    expect(
      screen.getByRole('button', { name: /Przedłuż token/ }),
    ).toBeInTheDocument();
  });

  it('hides extend for a paused token', async () => {
    await setup([item({ status: 'revoked' })]);

    expect(
      screen.queryByRole('button', { name: /Przedłuż token/ }),
    ).not.toBeInTheDocument();
  });

  it('hides extend for a token that never expires', async () => {
    await setup([item({ ttlDays: null, expiresAt: null })]);

    expect(
      screen.queryByRole('button', { name: /Przedłuż token/ }),
    ).not.toBeInTheDocument();
  });

  it('extends an expired token to the picked day and makes it active again', async () => {
    const { user } = await setup([item({ status: 'expired' })]);

    await user.click(
      screen.getByRole('button', { name: 'Przedłuż token Claude Desktop' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.change(dialog.getByLabelText(/Nowy termin ważności/), {
      target: { value: '2099-01-15' },
    });
    await user.click(dialog.getByRole('button', { name: 'Przedłuż' }));

    expect(await screen.findByText('Aktywny')).toBeInTheDocument();
    expect(screen.getByText(/Wygasa .*2099/)).toBeInTheDocument();
  });

  it('refuses a day in the past', async () => {
    const { user } = await setup([item()]);

    await user.click(
      screen.getByRole('button', { name: 'Przedłuż token Claude Desktop' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.change(dialog.getByLabelText(/Nowy termin ważności/), {
      target: { value: '2020-01-01' },
    });

    expect(dialog.getByRole('button', { name: 'Przedłuż' })).toBeDisabled();
    expect(
      dialog.getByText(/Wybierz dzień późniejszy niż obecny termin/),
    ).toBeInTheDocument();
  });

  it('refuses a day before the current expiry', async () => {
    const { user } = await setup([
      item({ expiresAt: '2099-06-10T10:00:00.000Z' }),
    ]);

    await user.click(
      screen.getByRole('button', { name: 'Przedłuż token Claude Desktop' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.change(dialog.getByLabelText(/Nowy termin ważności/), {
      target: { value: '2099-06-01' },
    });

    expect(dialog.getByRole('button', { name: 'Przedłuż' })).toBeDisabled();
  });

  it('keeps the token as is and explains when extending fails', async () => {
    const { user } = await setup([item({ status: 'expired' })]);
    server.use(
      http.post('/api/mcp-tokens/:id/extend/', () =>
        HttpResponse.json({
          code: 500,
          type: 'internal-server',
          message: 'no',
        }),
      ),
    );

    await user.click(
      screen.getByRole('button', { name: 'Przedłuż token Claude Desktop' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Przedłuż' }));

    expect(
      await screen.findByText('ACCESS_TOKEN_EXTEND_FAILED'),
    ).toBeInTheDocument();
    expect(screen.getByText('Wygasł')).toBeInTheDocument();
  });
});
