import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import {
  created,
  failure,
  page,
  stubApi,
  stubObserver,
  unfinished,
  updated,
  mockNotificationsBackend,
  type Page,
} from './notifications-backend';

mockNotificationsBackend();
beforeEach(() => stubObserver());

describe('notifications list', () => {
  it('lists notifications fetched from the backend', async () => {
    stubApi({ pages: { first: page([updated(), created()]) } });

    render(<Main />);

    expect(await screen.findByText('Zmieniono wydatek')).toBeInTheDocument();
    expect(screen.getByText('Dodano kategorię')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Powiadomienia' }),
    ).toBeInTheDocument();
  });

  it('shows the old value struck through and the new one highlighted', async () => {
    stubApi({ pages: { first: page([updated()]) } });

    render(<Main />);

    const diff = await screen.findByRole('group', { name: /Zmiany:/ });
    expect(within(diff).getAllByRole('deletion')[0]).toHaveTextContent(
      'Biedronka',
    );
    expect(within(diff).getAllByRole('insertion')[0]).toHaveTextContent('Lidl');
  });

  it('shows a created category as added values only', async () => {
    stubApi({ pages: { first: page([created()]) } });

    render(<Main />);

    const diff = await screen.findByRole('group', { name: /Zmiany:/ });
    expect(within(diff).queryByRole('deletion')).not.toBeInTheDocument();
    expect(within(diff).getByRole('insertion')).toBeInTheDocument();
    // The name is the row's own line, not repeated in the diff.
    expect(screen.getAllByText('Kawa')).toHaveLength(1);
  });

  it('summarises unfinished tasks and links to them, without a diff', async () => {
    stubApi({ pages: { first: page([unfinished()]) } });

    render(<Main />);

    expect(
      await screen.findByText(
        'Dziś: Siłownia, Zakupy, Bank · Niezrobione łącznie: 5',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: /Zmiany:/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Przejdź do zadań' }),
    ).toHaveAttribute('href', '/app/time/?date=2026-10-20');
  });

  it('marks unread notifications for screen readers', async () => {
    stubApi({
      pages: { first: page([updated('n-1'), created('n-2', true)]) },
    });

    render(<Main />);

    const [unread, read] = await screen.findAllByRole('listitem');
    expect(unread).toHaveTextContent('Nieprzeczytane: Zmieniono wydatek');
    expect(read).not.toHaveTextContent('Nieprzeczytane:');
  });

  it('shows how long ago each notification arrived', async () => {
    stubApi({ pages: { first: page([updated()]) } });

    render(<Main />);

    await screen.findByText('Zmieniono wydatek');
    expect(screen.getByText('przed chwilą')).toBeInTheDocument();
  });

  it('says old notifications are removed after 30 days', async () => {
    stubApi({ pages: { first: page([updated()]) } });

    render(<Main />);

    expect(
      await screen.findByText(
        'Powiadomienia starsze niż 30 dni są usuwane automatycznie.',
      ),
    ).toBeInTheDocument();
  });
});

describe('notifications loading and empty states', () => {
  it('shows card placeholders while loading, not the empty state', async () => {
    const { promise, resolve: release } = Promise.withResolvers<Page>();
    stubApi({ pages: { first: () => promise } });

    render(<Main />);

    expect(screen.queryByText('Brak powiadomień')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('list', { name: 'Powiadomienia' }),
    ).not.toBeInTheDocument();
    release(page([updated()]));
    expect(await screen.findByText('Zmieniono wydatek')).toBeInTheDocument();
  });

  it('explains an empty account with an icon, title and description', async () => {
    stubApi({ pages: { first: page([]) } });

    render(<Main />);

    expect(
      await screen.findByRole('heading', { name: 'Brak powiadomień' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/pojawi się tu informacja o zmianie/),
    ).toBeInTheDocument();
  });

  it('offers adding an expense as the way out of an empty account', async () => {
    stubApi({ pages: { first: page([]) } });

    render(<Main />);

    expect(
      await screen.findByRole('link', { name: 'Dodaj wydatek' }),
    ).toHaveAttribute('href', expect.stringContaining('/app/expenses/new/'));
  });

  it('shows an error with retry when loading fails', async () => {
    stubApi({ pages: { first: failure } });

    render(<Main />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('NOTIFICATIONS_LOAD')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeInTheDocument();
  });

  it('shows the list after a retry succeeds', async () => {
    let attempt = 0;
    stubApi({
      pages: {
        first: () => (++attempt === 1 ? failure : page([updated()])),
      },
    });
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Spróbuj ponownie' }),
    );

    await waitFor(() =>
      expect(screen.getByText('Zmieniono wydatek')).toBeInTheDocument(),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows loading, not the empty state, while a failed load is retried', async () => {
    let attempt = 0;
    stubApi({
      pages: {
        first: () => (++attempt === 1 ? failure : new Promise<Page>(() => {})),
      },
    });
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(screen.getByText('Ładowanie danych')).toBeInTheDocument();
    expect(screen.queryByText('Brak powiadomień')).toBeNull();
  });
});

describe('load failure without a message', () => {
  it('shows the error with retry when the failure has no message', async () => {
    stubApi({ pages: { first: { code: 500, type: 'internal-server' } } });

    render(<Main />);

    expect(
      await screen.findByText('Serwer nie podał przyczyny błędu.'),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
  });
});
