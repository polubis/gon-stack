import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { pickOption } from '@/__tests__/pick-option';
import { generate, SECRET, setup } from './access-tokens-backend';

describe('access token creation', () => {
  it('shows the secret right after generating', async () => {
    const { user, created } = await setup([]);

    await generate(user, 'Cursor');

    const reveal = await screen.findByRole('dialog', {
      name: 'Twój nowy token',
    });
    expect(within(reveal).getByText(SECRET)).toBeInTheDocument();
    expect(created).toEqual([{ name: 'Cursor', ttlDays: 30 }]);
  });

  it('never shows the secret again once the dialog is done', async () => {
    const { user } = await setup([]);
    await generate(user, 'Cursor');
    const reveal = await screen.findByRole('dialog', {
      name: 'Twój nowy token',
    });

    await user.click(within(reveal).getByRole('button', { name: 'Gotowe' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.queryByText(SECRET)).not.toBeInTheDocument();
    expect(screen.getByText('Cursor')).toBeInTheDocument();
    expect(screen.getByText('parka_mcp_Zq8x…Yb6k')).toBeInTheDocument();
  });

  it('shows the address of the site it is opened on', async () => {
    await setup([]);
    const endpoint = `${window.location.origin}/api/mcp/`;

    expect(screen.getByText(endpoint)).toBeInTheDocument();
  });

  it('puts the address of the site in the command that adds the client', async () => {
    const { user } = await setup([]);
    const endpoint = `${window.location.origin}/api/mcp/`;

    await generate(user, 'Cursor');

    const reveal = await screen.findByRole('dialog', {
      name: 'Twój nowy token',
    });
    expect(
      within(reveal).getByText(
        `claude mcp add --transport http parka ${endpoint} --header "Authorization: Bearer ${SECRET}"`,
      ),
    ).toBeInTheDocument();
  });

  it('stays silent on success, the secret dialog is the feedback', async () => {
    const { user } = await setup([]);

    await generate(user, 'Cursor');

    await screen.findByRole('dialog', { name: 'Twój nowy token' });
    expect(screen.queryByText('Utworzono token.')).not.toBeInTheDocument();
  });

  it('sends no expiry for a token that never expires', async () => {
    const { user, created } = await setup([]);
    await user.click(screen.getAllByRole('button', { name: /Generuj/ })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Nowy token' });
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Nazwa' }),
      'Forever',
    );

    await pickOption(
      user,
      within(dialog).getByRole('combobox', { name: 'Ważność' }),
      'Bez wygaśnięcia',
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Generuj token' }),
    );

    await screen.findByRole('dialog', { name: 'Twój nowy token' });
    expect(created).toEqual([{ name: 'Forever', ttlDays: null }]);
  });

  it('sends the name without surrounding spaces', async () => {
    const { user, created } = await setup([]);

    await generate(user, '  Cursor  ');

    await screen.findByRole('dialog', { name: 'Twój nowy token' });
    expect(created).toEqual([{ name: 'Cursor', ttlDays: 30 }]);
  });

  it('keeps the name within 60 characters', async () => {
    const { user } = await setup([]);
    await user.click(screen.getAllByRole('button', { name: /Generuj/ })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Nowy token' });
    const name = within(dialog).getByRole('textbox', { name: /Nazwa/ });

    await user.type(name, 'x'.repeat(75));

    expect(name).toHaveValue('x'.repeat(60));
  });

  it('copies the secret to the clipboard on request', async () => {
    const { user } = await setup([]);
    await generate(user, 'Cursor');
    const reveal = await screen.findByRole('dialog', {
      name: 'Twój nowy token',
    });

    await user.click(
      within(reveal).getByRole('button', { name: 'Kopiuj token' }),
    );

    expect(
      await within(reveal).findByRole('button', { name: 'Skopiowano' }),
    ).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(SECRET);
  });

  it('does not submit a blank name', async () => {
    const { user } = await setup([]);
    await user.click(screen.getAllByRole('button', { name: /Generuj/ })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Nowy token' });

    expect(
      within(dialog).getByRole('button', { name: 'Generuj token' }),
    ).toBeDisabled();
  });

  it('sends the chosen lifetime in days', async () => {
    const { user, created } = await setup([]);
    await user.click(screen.getAllByRole('button', { name: /Generuj/ })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Nowy token' });
    await user.type(
      within(dialog).getByRole('textbox', { name: /Nazwa/ }),
      'Weekly',
    );

    await pickOption(
      user,
      within(dialog).getByRole('combobox', { name: 'Ważność' }),
      '7 dni',
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Generuj token' }),
    );

    await screen.findByRole('dialog', { name: 'Twój nowy token' });
    expect(created).toEqual([{ name: 'Weekly', ttlDays: 7 }]);
  });

  it('generates with Enter from the name field', async () => {
    const { user, created } = await setup([]);
    await user.click(screen.getAllByRole('button', { name: /Generuj/ })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Nowy token' });

    await user.type(
      within(dialog).getByRole('textbox', { name: /Nazwa/ }),
      'Cursor{Enter}',
    );

    await screen.findByRole('dialog', { name: 'Twój nowy token' });
    expect(created).toEqual([{ name: 'Cursor', ttlDays: 30 }]);
  });

  it('does not submit a name made of spaces', async () => {
    const { user } = await setup([]);
    await user.click(screen.getAllByRole('button', { name: /Generuj/ })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Nowy token' });

    await user.type(
      within(dialog).getByRole('textbox', { name: /Nazwa/ }),
      '   ',
    );

    expect(
      within(dialog).getByRole('button', { name: 'Generuj token' }),
    ).toBeDisabled();
  });

  it('creates nothing when the form is dismissed with Escape', async () => {
    const { user, created } = await setup([]);
    await user.click(screen.getAllByRole('button', { name: /Generuj/ })[0]!);
    await screen.findByRole('dialog', { name: 'Nowy token' });

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(created).toEqual([]);
    expect(screen.getByText('Nie masz jeszcze tokenów')).toBeInTheDocument();
  });

  it('offers copying again when the clipboard refuses', async () => {
    const { user } = await setup([]);
    await generate(user, 'Cursor');
    const reveal = await screen.findByRole('dialog', {
      name: 'Twój nowy token',
    });
    const refuse = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockRejectedValue(new Error('denied'));

    await user.click(
      within(reveal).getByRole('button', { name: 'Kopiuj token' }),
    );

    await waitFor(() => expect(refuse).toHaveBeenCalled());
    expect(
      within(reveal).getByRole('button', { name: 'Kopiuj token' }),
    ).toBeInTheDocument();
    expect(
      within(reveal).queryByRole('button', { name: 'Skopiowano' }),
    ).not.toBeInTheDocument();
    refuse.mockRestore();
  });

  it('reports a failure with its code and a retry', async () => {
    const { user } = await setup([], { createStatus: 500 });

    await generate(user, 'Cursor');

    expect(
      await screen.findByText('Nie udało się utworzyć tokenu'),
    ).toBeInTheDocument();
    expect(screen.getByText('boom')).toBeInTheDocument();
    expect(screen.getByText('ACCESS_TOKEN_CREATE_FAILED')).toBeInTheDocument();
    expect(screen.queryByText(SECRET)).not.toBeInTheDocument();
  });
});
