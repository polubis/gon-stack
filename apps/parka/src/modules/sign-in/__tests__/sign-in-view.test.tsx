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

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  registerNavigator(null);
  server.resetHandlers();
});
afterAll(() => server.close());

describe('sign in form', () => {
  it('puts the whole card in the main landmark', () => {
    open();

    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { level: 1, name: 'Witaj ponownie!' }),
    );
  });

  it('greets the returning user with both fields empty', () => {
    const { email, password } = open();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Witaj ponownie!' }),
    ).toBeVisible();
    expect(email).toHaveValue('');
    expect(password).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('lets the browser fill in the saved credentials', () => {
    const { email, password } = open();

    expect(email).toHaveAttribute('autocomplete', 'email');
    expect(password).toHaveAttribute('autocomplete', 'current-password');
  });

  it('links to sign up and to password recovery', () => {
    open();

    expect(
      screen.getByRole('link', { name: 'Zarejestruj się' }),
    ).toHaveAttribute('href', '/sign-up/');
    expect(
      screen.getByRole('link', { name: 'Nie pamiętasz hasła?' }),
    ).toHaveAttribute('href', '/forgot-password/');
  });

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
