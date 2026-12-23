import { render, screen } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import { settingsBackend } from './settings-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const openSettings = async () => {
  server.use(...settingsBackend().handlers);
  render(<Main />);
  await screen.findByRole('heading', { name: 'Brak urządzeń' });
};

describe('settings without any device', () => {
  it('says when devices will show up', async () => {
    await openSettings();

    const hint = screen.getByText(
      'Urządzenia pojawią się tu po dodaniu pierwszego wydatku.',
    );

    expect(hint).toBeVisible();
  });

  it('offers adding the first expense', async () => {
    await openSettings();

    const action = screen.getByRole('link', { name: 'Dodaj wydatek' });

    expect(action).toHaveAttribute(
      'href',
      expect.stringContaining('/app/expenses/new/'),
    );
  });

  it('has nothing to identify', async () => {
    await openSettings();

    const identify = screen.queryByRole('button', {
      name: 'Rozpoznaj to urządzenie',
    });

    expect(identify).toBeNull();
  });
});
