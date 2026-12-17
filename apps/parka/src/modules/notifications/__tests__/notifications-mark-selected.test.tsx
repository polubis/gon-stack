import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import {
  failure,
  page,
  rows,
  startSelecting,
  stubApi,
  stubObserver,
  updated,
  mockNotificationsBackend,
} from './notifications-backend';

mockNotificationsBackend();
beforeEach(() => stubObserver());

const MARK_SELECTED_ONE = {
  name: 'Oznacz zaznaczone jako przeczytane (1)',
};

const selectFirst = async (user: ReturnType<typeof userEvent.setup>) => {
  await startSelecting(user);
  await user.click(
    screen.getAllByRole('checkbox', { name: /Zaznacz: Zmieniono wydatek/ })[0]!,
  );
  await user.click(screen.getByRole('button', { name: 'Akcje' }));
};

describe('marking selected notifications as read', () => {
  it('marks only the selected notifications as read and leaves select mode', async () => {
    const calls = stubApi({
      pages: { first: page([updated('n-1'), updated('n-2')], { unread: 2 }) },
    });
    const user = userEvent.setup();
    render(<Main />);
    await selectFirst(user);

    await user.click(screen.getByRole('menuitem', MARK_SELECTED_ONE));

    expect(await screen.findByText('1 nieprzeczytane')).toBeInTheDocument();
    expect(rows()).toHaveLength(2);
    expect(screen.getAllByText('Przeczytane')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Zaznacz' })).toBeInTheDocument();
    await waitFor(() =>
      expect(calls.filter((c) => c.method === 'PUT').map((c) => c.url)).toEqual(
        ['/api/notifications/n-1/'],
      ),
    );
  });

  it('cannot mark as read while nothing is selected', async () => {
    stubApi({ pages: { first: page([updated('n-1')]) } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);

    await user.click(screen.getByRole('button', { name: 'Akcje' }));

    expect(
      screen.getByRole('menuitem', {
        name: 'Oznacz zaznaczone jako przeczytane (0)',
      }),
    ).toBeDisabled();
  });

  it('brings the unread marks back when saving fails', async () => {
    stubApi({ pages: { first: page([updated('n-1')]) }, write: failure });
    const user = userEvent.setup();
    render(<Main />);
    await selectFirst(user);

    await user.click(screen.getByRole('menuitem', MARK_SELECTED_ONE));

    expect(
      await screen.findByText('NOTIFICATION_MARK_READ_FAILED'),
    ).toBeInTheDocument();
    expect(screen.getByText('1 nieprzeczytane')).toBeInTheDocument();
  });
});
