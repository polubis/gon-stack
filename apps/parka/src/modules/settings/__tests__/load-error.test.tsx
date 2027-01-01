import { http, HttpResponse } from 'msw';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import { settingsBackend } from './settings-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const openBroken = async () => {
  const backend = settingsBackend();
  backend.failing.load = 'Baza nie odpowiada';
  server.use(...backend.handlers);
  render(<Main />);
  return { backend, alert: await screen.findByRole('alert') };
};

describe('settings that fail to load', () => {
  it('explains the failure with its technical code', async () => {
    const { alert } = await openBroken();

    expect(alert).toHaveTextContent('Nie udało się wczytać ustawień');
    expect(alert).toHaveTextContent('SETTINGS_LOAD');
    expect(alert).toHaveTextContent('Baza nie odpowiada');
  });

  it('shows no settings sections', async () => {
    await openBroken();

    expect(screen.queryByRole('heading', { name: 'Urządzenia' })).toBeNull();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('offers a way back to the app', async () => {
    await openBroken();

    const back = screen.getByRole('link', { name: 'Wróć' });

    expect(back).toHaveAttribute('href', '/app/');
  });

  it('shows the settings after a successful retry', async () => {
    const { backend } = await openBroken();
    backend.failing.load = undefined;

    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Brak urządzeń' }),
    ).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('load failure without a message', () => {
  it('shows the error with retry when the failure has no message', async () => {
    server.use(...settingsBackend().handlers);
    server.use(
      http.get('/api/settings/', () =>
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
