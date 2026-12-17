import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import {
  created,
  failure,
  page,
  rows,
  stubApi,
  stubObserver,
  updated,
  mockNotificationsBackend,
} from './notifications-backend';

mockNotificationsBackend();
beforeEach(() => stubObserver());

const MARK_ONE = { name: 'Oznacz jako przeczytane' };
const MARK_ALL = { name: 'Oznacz wszystkie jako przeczytane' };

describe('unread counter', () => {
  it('counts unread from the server total, not from loaded pages', async () => {
    stubApi({
      pages: { first: page([updated(), updated('n-3', true)], { unread: 30 }) },
    });

    render(<Main />);

    expect(await screen.findByText('30 nieprzeczytanych')).toBeInTheDocument();
  });

  it('says everything is read when nothing is unread', async () => {
    stubApi({ pages: { first: page([created('n-3', true)]) } });

    render(<Main />);

    expect(await screen.findByText('Wszystko przeczytane')).toBeInTheDocument();
  });

  it('uses the singular form for a single unread notification', async () => {
    stubApi({ pages: { first: page([updated()]) } });

    render(<Main />);

    expect(await screen.findByText('1 nieprzeczytane')).toBeInTheDocument();
  });
});

describe('marking one as read', () => {
  it('keeps a notification visible, marked read, when it is marked as read', async () => {
    stubApi({
      pages: { first: page([updated(), created()], { unread: 12 }) },
    });
    const user = userEvent.setup();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    await user.click(screen.getAllByRole('button', MARK_ONE)[0]!);

    expect(await screen.findByText('11 nieprzeczytanych')).toBeInTheDocument();
    expect(rows()).toHaveLength(2);
    expect(screen.getByText('Przeczytane')).toBeInTheDocument();
    expect(screen.getAllByRole('button', MARK_ONE)).toHaveLength(1);
  });

  it('saves the read state of only that notification', async () => {
    const calls = stubApi({
      pages: { first: page([updated('n-1'), updated('n-2')]) },
    });
    const user = userEvent.setup();
    render(<Main />);
    await screen.findAllByText('Zmieniono wydatek');

    await user.click(screen.getAllByRole('button', MARK_ONE)[1]!);

    await waitFor(() =>
      expect(calls.filter((c) => c.method === 'PUT').map((c) => c.url)).toEqual(
        ['/api/notifications/n-2/'],
      ),
    );
  });

  it('brings the unread mark back when saving fails', async () => {
    stubApi({ pages: { first: page([updated()]) }, write: failure });
    const user = userEvent.setup();
    render(<Main />);

    await user.click(await screen.findByRole('button', MARK_ONE));

    expect(await screen.findByText('1 nieprzeczytane')).toBeInTheDocument();
    expect(
      screen.getByText('NOTIFICATION_MARK_READ_FAILED'),
    ).toBeInTheDocument();
    expect(rows()).toHaveLength(1);
  });
});

describe('marking all as read', () => {
  it('keeps every notification visible when all are marked as read', async () => {
    const calls = stubApi({
      pages: { first: page([updated(), created()], { unread: 7 }) },
    });
    const user = userEvent.setup();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    await user.click(screen.getByRole('button', MARK_ALL));

    expect(await screen.findByText('Wszystko przeczytane')).toBeInTheDocument();
    expect(rows()).toHaveLength(2);
    expect(screen.getAllByText('Przeczytane')).toHaveLength(2);
    expect(screen.getByRole('button', MARK_ALL)).toBeDisabled();
    await waitFor(() =>
      expect(calls.filter((c) => c.method === 'PUT').map((c) => c.url)).toEqual(
        ['/api/notifications/read-all/'],
      ),
    );
  });

  it('brings the unread marks back when marking all fails', async () => {
    stubApi({
      pages: { first: page([updated(), created()]) },
      write: failure,
    });
    const user = userEvent.setup();
    render(<Main />);
    await screen.findByText('Zmieniono wydatek');

    await user.click(screen.getByRole('button', MARK_ALL));

    expect(
      await screen.findByText('NOTIFICATION_MARK_ALL_READ_FAILED'),
    ).toBeInTheDocument();
    expect(screen.getByText('2 nieprzeczytanych')).toBeInTheDocument();
  });

  it('cannot mark all as read when everything is read', async () => {
    stubApi({ pages: { first: page([created('n-3', true)]) } });

    render(<Main />);

    await screen.findByText('Dodano kategorię');
    expect(screen.getByRole('button', MARK_ALL)).toBeDisabled();
  });
});
