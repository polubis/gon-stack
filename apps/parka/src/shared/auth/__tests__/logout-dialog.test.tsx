import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openModal } from '@/shared/router/modal-stack';
import { LogoutDialog } from '../presentation/logout-dialog';

const MODAL = 'logout';

const setup = (props: { all?: boolean; busy?: boolean } = {}) => {
  const onConfirm = vi.fn();
  openModal(MODAL);
  render(
    <LogoutDialog
      modal={MODAL}
      all={props.all ?? false}
      busy={props.busy ?? false}
      email="ada@example.com"
      onConfirm={onConfirm}
    />,
  );
  return { onConfirm };
};

afterEach(() => window.history.replaceState(null, '', '/'));

describe('sign-out confirmation', () => {
  it('names the account that will be signed out', () => {
    setup();

    expect(
      screen.getByRole('dialog', { name: 'Wylogować to konto?' }),
    ).toHaveAccessibleDescription(/ada@example\.com/);
  });

  it('warns that every account is signed out in the sign-out-all variant', () => {
    setup({ all: true });

    expect(
      screen.getByRole('dialog', { name: 'Wylogować ze wszystkich kont?' }),
    ).toHaveAccessibleDescription(/Wszystkie konta/);
  });

  it('signs out only after the confirmation', async () => {
    const { onConfirm } = setup();
    expect(onConfirm).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Wyloguj' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('does not sign out when cancelled', async () => {
    const { onConfirm } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Anuluj' }));

    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('locks both actions while signing out', () => {
    setup({ busy: true });

    expect(screen.getByRole('button', { name: 'Wyloguj' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Anuluj' })).toBeDisabled();
  });

  it('stays open on Escape while signing out', async () => {
    setup({ busy: true });

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
