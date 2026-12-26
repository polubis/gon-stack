import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse } from 'msw';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { registerNavigator } from '@/shared/router/navigation';
import { Main } from '../presentation/main';
import {
  answerRegister,
  redirect,
  rejection,
  serveRegister,
  server,
} from './register-server';

const push = vi.fn();

type User = ReturnType<typeof userEvent.setup>;

const submit = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Utwórz konto' }));

const open = () => {
  const user = userEvent.setup();
  render(<Main />);
  return user;
};

const fill = async (user: User, email: string, password: string) => {
  await user.type(screen.getByLabelText('E-mail'), email);
  await user.type(screen.getByLabelText('Hasło'), password);
};

const signUpWith = async (email: string, password = 'secret1') => {
  const user = open();
  await fill(user, email, password);
  await submit(user);
  return user;
};

const replaceEmail = async (user: User, email: string) => {
  await user.clear(screen.getByLabelText('E-mail'));
  await user.type(screen.getByLabelText('E-mail'), email);
};

const retry = () => screen.queryByRole('button', { name: 'Spróbuj ponownie' });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => registerNavigator({ push, replace: vi.fn() }));
afterEach(() => {
  registerNavigator(null);
  server.resetHandlers();
  push.mockReset();
});
afterAll(() => server.close());

describe('creating an account', () => {
  it('asks to confirm the e-mail and stays on the form', async () => {
    serveRegister();

    await signUpWith('ada@parka.test');

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Sprawdź skrzynkę e-mail i potwierdź rejestrację.',
    );
    expect(push).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('opens the app when no confirmation is needed', async () => {
    serveRegister({ success: redirect });

    await signUpWith('ada@parka.test');

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(push.mock.calls[0]![0]).toBe('/app/');
  });

  it.each([
    ['an e-mail without @', 'ada.parka.test', 'secret1'],
    ['a five character password', 'ada@parka.test', '12345'],
  ])('asks to correct %s without calling the server', async (_, mail, pass) => {
    const register = serveRegister();

    await signUpWith(mail, pass);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Popraw dane rejestracji');
    expect(alert).toHaveTextContent('SIGN_UP_INVALID_INPUT');
    expect(retry()).not.toBeInTheDocument();
    expect(register.attempts).toBe(0);
  });

  it('accepts a password of exactly six characters', async () => {
    serveRegister();

    await signUpWith('ada@parka.test', '123456');

    expect(await screen.findByRole('status')).toBeVisible();
  });

  it('explains a taken address with a code and a way back', async () => {
    serveRegister();

    await signUpWith('taken@parka.test');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się założyć konta');
    expect(alert).toHaveTextContent('SIGN_UP_REJECTED');
    expect(alert).toHaveTextContent('Nie można założyć konta na te dane.');
    expect(screen.getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('asks to correct a field spoiled before the retry', async () => {
    const register = serveRegister();
    const user = await signUpWith('taken@parka.test');
    await screen.findByRole('alert');

    await user.clear(screen.getByLabelText('E-mail'));
    await user.click(retry()!);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'SIGN_UP_INVALID_INPUT',
    );
    expect(register.attempts).toBe(1);
  });

  it('retries from the error with another address', async () => {
    serveRegister();
    const user = await signUpWith('taken@parka.test');
    await screen.findByRole('alert');

    await replaceEmail(user, 'ada@parka.test');
    await user.click(retry()!);

    expect(await screen.findByRole('status')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('withdraws the confirmation notice when the next attempt fails', async () => {
    serveRegister();
    const user = await signUpWith('ada@parka.test');
    await screen.findByRole('status');

    await replaceEmail(user, 'taken@parka.test');
    await submit(user);

    expect(await screen.findByRole('alert')).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('drops the validation message once the input is valid', async () => {
    serveRegister();
    const user = await signUpWith('nope', '123');

    await replaceEmail(user, 'ada@parka.test');
    await user.type(screen.getByLabelText('Hasło'), '456');
    await submit(user);

    expect(await screen.findByRole('status')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('locks the button while waiting for the answer', async () => {
    const register = serveRegister({ held: true });

    await signUpWith('ada@parka.test');

    const busy = screen.getByRole('button', { name: 'Chwila…' });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute('aria-busy', 'true');

    register.release();
    await screen.findByRole('status');
  });

  it('asks the server once when Enter is pressed twice', async () => {
    const register = serveRegister({ held: true });
    const user = open();

    await fill(user, 'ada@parka.test', 'secret1{Enter}{Enter}');
    register.release();

    await screen.findByRole('status');
    expect(register.attempts).toBe(1);
  });

  it('shows a generic reason when the server names none', async () => {
    answerRegister(() => rejection());

    await signUpWith('ada@parka.test');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Serwer odrzucił żądanie. Spróbuj ponownie.',
    );
  });

  it.each([
    ['is unreachable', () => HttpResponse.error()],
    ['answers with a web page', () => new HttpResponse('<html>oops</html>')],
  ])('reports a server that %s and recovers on retry', async (_, respond) => {
    answerRegister(respond);
    const user = await signUpWith('ada@parka.test');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'SIGN_UP_REJECTED',
    );

    serveRegister();
    await user.click(retry()!);

    expect(await screen.findByRole('status')).toBeVisible();
  });
});
