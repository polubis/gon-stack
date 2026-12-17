import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import {
  page,
  startSelecting,
  stubApi,
  stubObserver,
  three,
  mockNotificationsBackend,
} from './notifications-backend';

mockNotificationsBackend();
beforeEach(() => stubObserver());

const UNREAD_BOX = { name: /Zaznacz: Zmieniono wydatek/ };

describe('selecting notifications', () => {
  it('counts how many notifications are selected', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);

    await user.click(screen.getAllByRole('checkbox', UNREAD_BOX)[0]!);

    expect(screen.getByText('Zaznaczono: 1')).toBeInTheDocument();
  });

  it('unticks a notification when its checkbox is clicked again', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);
    const [first] = screen.getAllByRole('checkbox', UNREAD_BOX);

    await user.click(first!);
    await user.click(first!);

    expect(first).not.toBeChecked();
    expect(screen.getByText('Zaznaczono: 0')).toBeInTheDocument();
  });

  it('selects with the keyboard', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);
    const [first] = screen.getAllByRole('checkbox', UNREAD_BOX);

    for (let i = 0; i < 20 && document.activeElement !== first; i++)
      await user.tab();
    await user.keyboard(' ');

    expect(first).toBeChecked();
    expect(screen.getByText('Zaznaczono: 1')).toBeInTheDocument();
  });

  it('selects everything, then clears the selection with the same button', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);

    await user.click(screen.getByRole('button', { name: 'Zaznacz wszystkie' }));

    expect(screen.getByText('Zaznaczono: 3')).toBeInTheDocument();
    for (const box of screen.getAllByRole('checkbox'))
      expect(box).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Odznacz wszystkie' }));

    expect(screen.getByText('Zaznaczono: 0')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Zaznacz wszystkie' }),
    ).toBeInTheDocument();
  });

  it('shows no checkboxes outside select mode', async () => {
    stubApi({ pages: { first: three() } });
    render(<Main />);

    await screen.findAllByText('Zmieniono wydatek');

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('starts a fresh selection after leaving select mode', async () => {
    stubApi({ pages: { first: three() } });
    const user = userEvent.setup();
    render(<Main />);
    await startSelecting(user);
    await user.click(screen.getByRole('button', { name: 'Zaznacz wszystkie' }));
    await user.click(screen.getByRole('button', { name: 'Anuluj' }));

    await user.click(screen.getByRole('button', { name: 'Zaznacz' }));

    expect(screen.getByText('Zaznaczono: 0')).toBeInTheDocument();
  });

  it('cannot start selecting in an empty account', async () => {
    stubApi({ pages: { first: page([]) } });

    render(<Main />);

    expect(
      await screen.findByRole('button', { name: 'Zaznacz' }),
    ).toBeDisabled();
  });
});
