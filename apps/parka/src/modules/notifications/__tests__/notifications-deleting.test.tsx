import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import {
  failure,
  rows,
  startSelecting,
  stubApi,
  stubObserver,
  three,
  mockNotificationsBackend,
} from './notifications-backend';

mockNotificationsBackend();
beforeEach(() => stubObserver());

const openActions = async (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Akcje' }));

const selectAllAndAskToDelete = async (
  user: ReturnType<typeof userEvent.setup>,
) => {
  await startSelecting(user);
  await user.click(screen.getByRole('button', { name: 'Zaznacz wszystkie' }));
  await openActions(user);
  await user.click(
    screen.getByRole('menuitem', { name: 'Usuń zaznaczone (3)' }),
  );
};

describe('deleting notifications', () => {
  it('deletes only the selected notifications after confirmation', async () => {
    const calls = stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);

    await user.click(
      screen.getAllByRole('checkbox', {
        name: /Zaznacz: Zmieniono wydatek/,
      })[0]!,
    );
    await openActions(user);
    await user.click(
      screen.getByRole('menuitem', { name: 'Usuń zaznaczone (1)' }),
    );
    await user.click(await screen.findByRole('button', { name: 'Usuń' }));

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(calls.find((c) => c.method === 'DELETE')?.body).toEqual({
      ids: ['n-1'],
    });
    expect(screen.getByRole('button', { name: 'Zaznacz' })).toBeInTheDocument();
  });

  it('asks about a single notification in the singular', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);
    await user.click(
      screen.getAllByRole('checkbox', {
        name: /Zaznacz: Zmieniono wydatek/,
      })[0]!,
    );
    await openActions(user);

    await user.click(
      screen.getByRole('menuitem', { name: 'Usuń zaznaczone (1)' }),
    );

    expect(
      await screen.findByText('Usunąć zaznaczone powiadomienie?'),
    ).toBeInTheDocument();
  });

  it('asks about several notifications with their count', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);

    await selectAllAndAskToDelete(user);

    expect(
      await screen.findByText('Usunąć zaznaczone powiadomienia (3)?'),
    ).toBeInTheDocument();
  });

  it('keeps everything when the confirmation is cancelled', async () => {
    const calls = stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await selectAllAndAskToDelete(user);

    await user.click(await screen.findByRole('button', { name: 'Anuluj' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Usuń' }),
      ).not.toBeInTheDocument(),
    );
    expect(rows()).toHaveLength(3);
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
  });

  it('cannot delete while nothing is selected', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);

    await openActions(user);

    expect(
      screen.getByRole('menuitem', { name: 'Usuń zaznaczone (0)' }),
    ).toBeDisabled();
  });

  it('leaves select mode without deleting', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);

    await user.click(screen.getByRole('button', { name: 'Anuluj' }));

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zaznacz' })).toBeInTheDocument();
  });

  it('brings the notifications back when deleting fails', async () => {
    stubApi({ pages: { first: three() }, write: failure });
    const user = userEvent.setup();
    render(<Main />);
    await selectAllAndAskToDelete(user);
    await user.click(await screen.findByRole('button', { name: 'Usuń' }));

    expect(
      await screen.findByText('NOTIFICATION_DELETE_FAILED'),
    ).toBeInTheDocument();
    expect(rows()).toHaveLength(3);
  });
});
