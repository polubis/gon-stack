import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Main } from '../presentation/main';
import {
  failure,
  page,
  rows,
  stubApi,
  stubObserver,
  updated,
  mockNotificationsBackend,
  type Page,
} from './notifications-backend';

mockNotificationsBackend();

const twoPages = () => ({
  first: page([updated('n-1'), updated('n-2')], {
    nextCursor: 'c1',
    unread: 4,
  }),
  c1: page([updated('n-3'), updated('n-4')], { unread: 4 }),
});

const failNextPageOnce = () => {
  let calls = 0;
  stubApi({
    pages: {
      first: page([updated('n-1')], { nextCursor: 'c1' }),
      c1: () => (++calls === 1 ? failure : page([updated('n-2')])),
    },
  });
};

describe('notifications infinite scroll', () => {
  it('loads the next page when the end of the list scrolls into view', async () => {
    stubApi({ pages: twoPages() });
    const scrollToEnd = stubObserver();
    render(<Main />);
    await screen.findAllByText('Zmieniono wydatek');
    expect(rows()).toHaveLength(2);

    scrollToEnd();

    await waitFor(() => expect(rows()).toHaveLength(4));
    expect(screen.getByText('To wszystkie powiadomienia.')).toBeInTheDocument();
  });

  it('does not duplicate a notification that appears on two pages', async () => {
    stubApi({
      pages: {
        first: page([updated('n-1'), updated('n-2')], { nextCursor: 'c1' }),
        c1: page([updated('n-2'), updated('n-3')]),
      },
    });
    const scrollToEnd = stubObserver();
    render(<Main />);
    await screen.findAllByText('Zmieniono wydatek');

    scrollToEnd();

    await waitFor(() => expect(rows()).toHaveLength(3));
  });

  it('offers a load more button when scrolling cannot be observed', async () => {
    stubApi({ pages: twoPages() });
    vi.stubGlobal('IntersectionObserver', undefined);
    const user = userEvent.setup();
    render(<Main />);

    await user.click(
      await screen.findByRole('button', { name: 'Wczytaj więcej' }),
    );

    await waitFor(() => expect(rows()).toHaveLength(4));
  });

  it('closes a single page list with the end line and no load more', async () => {
    stubApi({ pages: { first: page([updated()]) } });
    stubObserver();

    render(<Main />);

    expect(
      await screen.findByText('To wszystkie powiadomienia.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Wczytaj więcej' }),
    ).not.toBeInTheDocument();
  });

  it('shows card placeholders while the next page loads', async () => {
    const { promise, resolve: release } = Promise.withResolvers<Page>();
    stubApi({
      pages: {
        first: page([updated('n-1')], { nextCursor: 'c1' }),
        c1: () => promise,
      },
    });
    const scrollToEnd = stubObserver();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    scrollToEnd();

    expect(
      await screen.findByText('Wczytuję kolejne powiadomienia'),
    ).toBeInTheDocument();
    expect(rows()).toHaveLength(1);
    release(page([updated('n-2')]));
    await waitFor(() => expect(rows()).toHaveLength(2));
  });

  it('offers a retry when the next page fails', async () => {
    failNextPageOnce();
    const scrollToEnd = stubObserver();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    scrollToEnd();

    expect(
      await screen.findByText('NOTIFICATIONS_LOAD_MORE'),
    ).toBeInTheDocument();
    expect(rows()).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeInTheDocument();
  });

  it('continues with the next page after the retry', async () => {
    failNextPageOnce();
    const scrollToEnd = stubObserver();
    const user = userEvent.setup();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');
    scrollToEnd();
    await screen.findByText('NOTIFICATIONS_LOAD_MORE');

    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(screen.getByText('To wszystkie powiadomienia.')).toBeInTheDocument();
  });
});

describe('load failure without a message', () => {
  it('shows the error with retry when the failure has no message', async () => {
    stubApi({
      pages: {
        first: page([updated('n-1')], { nextCursor: 'c1' }),
        c1: { code: 500, type: 'internal-server' },
      },
    });
    const scrollToEnd = stubObserver();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    scrollToEnd();

    expect(
      await screen.findByText('Serwer nie podał przyczyny błędu.'),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
  });
});
