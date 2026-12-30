import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import { ProfileEditModal } from '../presentation/profile-modal';
import { settingsBackend } from './settings-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const openModal = () => {
  window.history.replaceState(null, '', '/app/?modal=profile');
  return render(<ProfileEditModal />);
};

const openProfile = () => {
  const backend = settingsBackend();
  server.use(...backend.handlers);
  return { backend, view: openModal() };
};

const nameField = () =>
  screen.findByRole('textbox', { name: 'Imię i nazwisko' });
const saveButton = () => screen.getByRole('button', { name: 'Zapisz' });
const closed = () =>
  waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

describe('profile edit', () => {
  it('shows the saved name and no e-mail field', async () => {
    openProfile();

    const name = await nameField();

    expect(name).toHaveValue('Ada');
    expect(screen.queryByRole('textbox', { name: 'E-mail' })).toBeNull();
  });

  it('keeps saving disabled while the name is unchanged', async () => {
    openProfile();
    const name = await nameField();

    await userEvent.type(name, '  ');

    expect(saveButton()).toBeDisabled();
  });

  it('enables saving once the name changes', async () => {
    openProfile();
    const name = await nameField();

    await userEvent.type(name, 'm');

    expect(saveButton()).toBeEnabled();
  });

  it('blocks saving an empty name', async () => {
    openProfile();
    const name = await nameField();

    await userEvent.clear(name);

    expect(saveButton()).toBeDisabled();
  });

  it('closes after Enter and keeps the trimmed name', async () => {
    const { view } = openProfile();
    const name = await nameField();

    await userEvent.clear(name);
    await userEvent.type(name, '  Anna  {Enter}');
    await closed();
    view.unmount();
    openModal();

    expect(await nameField()).toHaveValue('Anna');
  });

  it.each([
    [
      'the close button',
      () => userEvent.click(screen.getByRole('button', { name: 'Zamknij' })),
    ],
    ['Escape', () => userEvent.keyboard('{Escape}')],
  ])('discards the draft on %s', async (_, dismiss) => {
    const { view } = openProfile();
    await userEvent.type(await nameField(), 'x');

    await dismiss();
    await closed();
    view.unmount();
    openModal();

    expect(await nameField()).toHaveValue('Ada');
  });

  it('reports a failed save after closing', async () => {
    const { backend } = openProfile();
    const name = await nameField();
    backend.failing.save = 'Baza nie odpowiada';

    await userEvent.type(name, 'm{Enter}');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('SETTINGS_UPDATE_FAILED');
    expect(alert).toHaveTextContent('Baza nie odpowiada');
  });

  it('shows the load error code instead of the form', async () => {
    const backend = settingsBackend();
    backend.failing.load = 'Sesja wygasła';
    server.use(...backend.handlers);

    openModal();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('SETTINGS_LOAD');
    expect(alert).toHaveTextContent('Sesja wygasła');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('keeps the profile form off the settings page', async () => {
    server.use(...settingsBackend().handlers);

    render(<Main />);
    await screen.findByRole('heading', { name: 'Wygląd' });

    expect(
      screen.queryByRole('textbox', { name: 'Imię i nazwisko' }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Zmień zdjęcie profilowe' }),
    ).toBeNull();
    expect(screen.queryByRole('link', { name: /Powiadomienia/ })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Kategorie' })).toBeNull();
  });

  it('stops the name at 100 characters', async () => {
    openProfile();
    const name = await nameField();

    await userEvent.clear(name);
    await userEvent.type(name, 'a'.repeat(101));

    expect(name).toHaveValue('a'.repeat(100));
  });
});
