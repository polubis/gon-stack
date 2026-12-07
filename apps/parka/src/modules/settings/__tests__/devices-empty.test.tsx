import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';

const settings = {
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

describe('empty devices in settings', () => {
  it('offers adding the first expense when no device is known', async () => {
    server.use(
      http.get('/api/settings/', () =>
        HttpResponse.json({ code: 200, data: settings }),
      ),
    );

    render(<Main />);

    expect(
      await screen.findByRole('heading', { name: 'Brak urządzeń' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Dodaj wydatek' })).toHaveAttribute(
      'href',
      expect.stringContaining('/app/expenses/new/'),
    );
  });
});
