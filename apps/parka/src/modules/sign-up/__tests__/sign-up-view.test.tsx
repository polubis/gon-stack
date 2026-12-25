import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import { serveRegister, server } from './register-server';

const open = () => {
  const user = userEvent.setup();
  render(<Main />);
  return {
    user,
    email: screen.getByLabelText('E-mail'),
    password: screen.getByLabelText('Hasło'),
  };
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('sign up form', () => {
  it('invites to create an account with nothing filled in or reported', () => {
    const { email, password } = open();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Załóż konto' }),
    ).toBeVisible();
    expect(email).toHaveValue('');
    expect(password).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('tells the password rule up front and ties it to the field', () => {
    const { password } = open();

    expect(password).toHaveAccessibleDescription('Min. 6 znaków.');
  });

  it('asks the password manager for a new password', () => {
    const { email, password } = open();

    expect(email).toHaveAttribute('autocomplete', 'email');
    expect(password).toHaveAttribute('autocomplete', 'new-password');
  });

  it('links existing users to sign in', () => {
    open();

    expect(screen.getByRole('link', { name: 'Zaloguj się' })).toHaveAttribute(
      'href',
      '/sign-in/',
    );
  });

  it('keeps social sign up disabled until it ships', () => {
    open();

    expect(screen.getByRole('button', { name: /Google/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Apple/ })).toBeDisabled();
  });

  it('hides the password until asked to show it', async () => {
    const { user, password } = open();
    await user.type(password, 'secret1');
    expect(password).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Pokaż hasło' }));

    expect(password).toHaveAttribute('type', 'text');
    expect(password).toHaveValue('secret1');
  });

  it.each(['E-mail', 'Hasło'])(
    'offers to clear %s only when it has a value',
    async (label) => {
      const { user } = open();
      const field = screen.getByLabelText(label);
      const clear = () =>
        screen.queryByRole('button', { name: `Wyczyść: ${label}` });
      expect(clear()).not.toBeInTheDocument();

      await user.type(field, 'value');
      await user.click(clear()!);

      expect(field).toHaveValue('');
      expect(field).toHaveFocus();
      expect(clear()).not.toBeInTheDocument();
    },
  );

  it('creates the account with the keyboard alone', async () => {
    serveRegister();
    const { user, email, password } = open();

    await user.tab();
    expect(email).toHaveFocus();
    await user.keyboard('ada@parka.test');
    await user.tab();
    await user.tab();
    expect(password).toHaveFocus();
    await user.keyboard('secret1{Enter}');

    expect(await screen.findByRole('status')).toBeVisible();
  });
});
