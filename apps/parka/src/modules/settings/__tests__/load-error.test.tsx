import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';

const SETTINGS = {
  profile: { name: 'Ada' },
  notifications: {
    push: false,
    email: true,
    limitWarnings: true,
    receiptConfirmations: true,
    limitAlerts: true,
  },
  devices: [],
};

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('settings that fail to load', () => {
  it('explains the failure with its technical code', async () => {
    server.use(
      http.get('/api/settings/', () =>
        HttpResponse.json({ code: 500, message: 'Baza nie odpowiada' }),
      ),
    );

    render(<Main />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się wczytać ustawień');
    expect(alert).toHaveTextContent('SETTINGS_LOAD');
    expect(alert).toHaveTextContent('Baza nie odpowiada');
  });

  it('offers a way back to the app', async () => {
    server.use(
      http.get('/api/settings/', () =>
        HttpResponse.json({ code: 500, message: 'boom' }),
      ),
    );

    render(<Main />);

    expect(await screen.findByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/app/',
    );
  });

  it('shows the settings after a successful retry', async () => {
    let failing = true;
    server.use(
      http.get('/api/settings/', () => {
        return failing
          ? HttpResponse.json({ code: 500, message: 'boom' })
          : HttpResponse.json({ code: 200, data: SETTINGS });
      }),
      http.get('/api/avatar/', () =>
        HttpResponse.json({ code: 200, data: null }),
      ),
    );
    render(<Main />);
    await screen.findByRole('alert');
    failing = false;

    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Brak urządzeń' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
