import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { registerNavigator } from '@/shared/router/navigation';
import { Main } from '../presentation/main';
import { serveLogin, server } from './login-server';

const open = () => {
  const user = userEvent.setup();
  render(<Main />);
  return {
    user,
    email: screen.getByLabelText('E-mail'),
    password: screen.getByLabelText('Hasło'),
    submit: screen.getByRole('button', { name: 'Zaloguj się' }),
  };
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  registerNavigator(null);
  server.resetHandlers();
});
afterAll(() => server.close());

describe('sign in form', () => {
  it('greets the returning user with both fields empty', () => {
    const { email, password } = open();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Witaj ponownie!' }),
    ).toBeVisible();
    expect(email).toHaveValue('');
    expect(password).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('announces both fields as required', () => {
    const { email, password } = open();

    expect(email).toBeRequired();
    expect(password).toBeRequired();
  });

  it('lets the browser fill in the saved credentials', () => {
    const { email, password } = open();

    expect(email).toHaveAttribute('autocomplete', 'email');
    expect(password).toHaveAttribute('autocomplete', 'current-password');
  });

  it('links to sign up and password recovery', () => {
    open();

    expect(
      screen.getByRole('link', { name: 'Zarejestruj się' }),
    ).toHaveAttribute('href', '/sign-up/');
    expect(
      screen.getByRole('link', { name: 'Nie pamiętasz hasła?' }),
    ).toBeVisible();
  });

  it('keeps social sign in disabled as coming soon', () => {
    open();

    expect(
      screen.getByRole('button', { name: 'Zaloguj przez Google (wkrótce)' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Zaloguj przez Apple (wkrótce)' }),
    ).toBeDisabled();
  });

  it('shows and hides the password on demand', async () => {
    const { user, password } = open();
    await user.type(password, 'secret1');
    expect(password).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Pokaż hasło' }));
    expect(password).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Ukryj hasło' }));
    expect(password).toHaveAttribute('type', 'password');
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

  it('signs in with the keyboard alone', async () => {
    serveLogin();
    const push = vi.fn();
    registerNavigator({ push, replace: vi.fn() });
    const { user, email, password } = open();

    await user.tab();
    expect(email).toHaveFocus();
    await user.keyboard('ada@parka.test');
    await user.tab();
    await user.tab();
    expect(password).toHaveFocus();
    await user.keyboard('secret1{Enter}');

    await waitFor(() => expect(push).toHaveBeenCalled());
  });
});
