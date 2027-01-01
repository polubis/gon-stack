import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  findRow,
  openScreen,
  rowNames,
  stubApi,
  server,
} from './categories-backend';

const openFailing = async () => {
  const api = stubApi();
  api.fail('GET');
  return openScreen(undefined, api);
};

describe('categories layout', () => {
  it('shows the list once the categories loaded', async () => {
    await openScreen();

    expect(await findRow('Food')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('replaces the view with a coded error that has a way back', async () => {
    await openFailing();

    const alert = await screen.findByRole('alert');

    expect(alert).toHaveTextContent('Nie udało się wczytać kategorii');
    expect(alert).toHaveTextContent('CATEGORIES_LOAD');
    expect(alert).toHaveTextContent('Błąd serwera');
    expect(screen.getByRole('heading', { name: 'Kategorie' })).toBeVisible();
    expect(within(alert).getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/app/settings/',
    );
    expect(rowNames()).toEqual([]);
  });

  it('brings the list back after a successful retry', async () => {
    const { user, api } = await openFailing();
    await screen.findByRole('alert');
    api.recover();

    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(await findRow('Food')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('load failure without a message', () => {
  it('shows the error with retry when the failure has no message', async () => {
    const api = stubApi();
    server.use(
      http.get('/api/categories/', () =>
        HttpResponse.json({ code: 500, type: 'internal-server' }),
      ),
    );
    await openScreen(undefined, api);

    expect(
      await screen.findByText('Serwer nie podał przyczyny błędu.'),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
  });
});
