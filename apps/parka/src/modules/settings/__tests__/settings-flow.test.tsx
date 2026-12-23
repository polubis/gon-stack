import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import { device, settings, settingsBackend } from './settings-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  delete document.documentElement.dataset.theme;
});
afterAll(() => server.close());

const openSettings = () => {
  const backend = settingsBackend(
    settings({ devices: [device({ id: 'device-1' })] }),
  );
  server.use(...backend.handlers);
  return { backend, view: render(<Main />) };
};

const loaded = () => screen.findByRole('heading', { name: 'Urządzenia' });
const tab = (name: string) => screen.getByRole('tab', { name });
const pickRocket = () =>
  userEvent.click(screen.getByRole('radio', { name: 'Rakieta' }));
const rocket = () => screen.getByRole('radio', { name: 'Rakieta' });

describe('settings view', () => {
  it('shows the sections once the settings arrive', async () => {
    openSettings();

    await loaded();

    for (const name of [
      'Wygląd',
      'Bezpieczeństwo i prywatność',
      'Powiadomienia',
    ])
      expect(screen.getByRole('heading', { name })).toBeVisible();
  });

  it.each([
    ['RODO — Twoje dane', '/app/privacy/'],
    ['AI — jak to działa', '/app/ai-info/'],
    ['Raport miesięczny', '/app/reports/'],
    ['Eksport danych', '/app/data-export/'],
    ['Tokeny MCP', '/app/access-tokens/'],
  ])('leads to "%s"', async (name, path) => {
    openSettings();
    await loaded();

    const link = screen.getByRole('link', { name });

    expect(link).toHaveAttribute('href', expect.stringContaining(path));
  });

  it('starts with the light theme', async () => {
    openSettings();

    await loaded();

    expect(tab('Jasny')).toHaveAttribute('aria-selected', 'true');
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('switches to the dark theme and keeps it on the next visit', async () => {
    const { view } = openSettings();
    await loaded();

    await userEvent.click(tab('Ciemny'));
    view.unmount();
    render(<Main />);
    await loaded();

    expect(tab('Ciemny')).toHaveAttribute('aria-selected', 'true');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('moves between themes with the arrow keys', async () => {
    openSettings();
    await loaded();
    tab('Jasny').focus();

    await userEvent.keyboard('{ArrowLeft}');

    expect(tab('Ciemny')).toHaveFocus();
    expect(tab('Ciemny')).toHaveAttribute('aria-selected', 'true');
  });

  it('saves a change without any message', async () => {
    const { view } = openSettings();
    await loaded();

    await pickRocket();
    view.unmount();
    render(<Main />);
    await loaded();

    expect(rocket()).toBeChecked();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('rolls the change back and explains when saving fails', async () => {
    const { backend } = openSettings();
    await loaded();
    backend.failing.save = 'Baza nie odpowiada';

    await pickRocket();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się zapisać ustawień');
    expect(alert).toHaveTextContent('SETTINGS_UPDATE_FAILED');
    expect(alert).toHaveTextContent('Baza nie odpowiada');
    expect(rocket()).not.toBeChecked();
  });

  it('saves the change on retry', async () => {
    const { backend } = openSettings();
    await loaded();
    backend.failing.save = 'boom';
    await pickRocket();
    await screen.findByRole('alert');
    backend.failing.save = undefined;

    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    await waitFor(() => expect(rocket()).toBeChecked());
  });

  it('dismisses the failure message', async () => {
    const { backend } = openSettings();
    await loaded();
    backend.failing.save = 'boom';
    await pickRocket();
    await screen.findByRole('alert');

    await userEvent.click(screen.getByRole('button', { name: 'Zamknij' }));

    expect(screen.queryByRole('alert')).toBeNull();
  });
});
