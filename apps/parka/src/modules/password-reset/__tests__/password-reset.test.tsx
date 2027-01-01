import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ForgotPassword } from '../presentation/forgot-password';
import { ResetPassword } from '../presentation/reset-password';

const server = setupServer();

const ok = () => HttpResponse.json({ code: 200, ok: true });
const refusal = (code: number, type: string, message: string) =>
  HttpResponse.json({ code, type, message }, { status: code });

const answer = (path: 'forgot' | 'reset', respond: () => Response) =>
  server.use(http.post(`/api/auth/${path}-password/`, respond));

const askFor = async (email: string) => {
  const user = userEvent.setup();
  render(<ForgotPassword />);
  await user.type(screen.getByLabelText('E-mail'), email);
  await user.click(screen.getByRole('button', { name: 'Wyślij link' }));
  return user;
};

const setPassword = async (password: string) => {
  const user = userEvent.setup();
  render(<ResetPassword />);
  await user.type(screen.getByLabelText('Nowe hasło'), password);
  await user.click(screen.getByRole('button', { name: 'Ustaw hasło' }));
};

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  window.location.hash = '';
});
afterAll(() => server.close());

describe('asking for a reset link', () => {
  it('confirms without saying whether the account exists', async () => {
    answer('forgot', ok);

    await askFor('ada@parka.test');

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Jeśli konto z tym adresem istnieje',
    );
  });

  it('stops at an address that is not one', async () => {
    await askFor('ada');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Podaj poprawny adres e-mail.',
    );
  });

  it('asks to wait when there were too many requests', async () => {
    answer('forgot', () =>
      refusal(429, 'too-many-requests', 'Too many attempts'),
    );

    await askFor('ada@parka.test');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Zbyt wiele prób.',
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('sends again on retry', async () => {
    answer('forgot', () => refusal(500, 'internal-server', 'boom'));
    const user = await askFor('ada@parka.test');
    await screen.findByRole('alert');

    answer('forgot', ok);
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(await screen.findByRole('status')).toBeVisible();
  });
});

describe('setting a new password', () => {
  it('saves it and leads to sign in', async () => {
    window.location.hash = '#token_hash=abc';
    answer('reset', ok);

    await setPassword('secret123');

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Hasło zostało zmienione.',
    );
    expect(
      screen.getByRole('link', { name: 'Wróć do logowania' }),
    ).toHaveAttribute('href', '/sign-in/');
  });

  it('offers a new link once the link is expired or used', async () => {
    window.location.hash = '#token_hash=abc';
    answer('reset', () =>
      refusal(400, 'bad-request', 'Reset link is invalid or has expired'),
    );

    await setPassword('secret123');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'RESET_LINK_INVALID',
    );
    expect(
      screen.getByRole('button', { name: 'Poproś o nowy link' }),
    ).toBeVisible();
    expect(screen.queryByLabelText('Nowe hasło')).not.toBeInTheDocument();
  });

  it('shows the same error for an address without a token', () => {
    render(<ResetPassword />);

    expect(screen.getByRole('alert')).toHaveTextContent('Link nie działa');
  });

  it('refuses a password that is too short', async () => {
    window.location.hash = '#token_hash=abc';

    await setPassword('abc');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Hasło musi mieć od 6 do 72 znaków.',
    );
  });
});
