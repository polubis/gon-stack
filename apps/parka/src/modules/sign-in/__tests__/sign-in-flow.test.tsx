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
import { answerLogin, serveLogin, server } from './login-server';

const push = vi.fn();

const open = () => {
  const user = userEvent.setup();
  render(<Main />);
  return user;
};

type User = ReturnType<typeof userEvent.setup>;

const fill = async (user: User, email: string, password: string) => {
  await user.type(screen.getByLabelText('E-mail'), email);
  await user.type(screen.getByLabelText('Hasło'), password);
};

const submit = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Zaloguj się' }));

const signInWith = async (email: string, password: string) => {
  const user = open();
  await fill(user, email, password);
  await submit(user);
  return user;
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

describe('signing in', () => {
  it('opens the app for the right password', async () => {
    serveLogin();

    await signInWith('ada@parka.test', 'secret1');

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(push.mock.calls[0]![0]).toBe('/app/');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['an e-mail without @', 'ada.parka.test', 'secret1'],
    ['a five character password', 'ada@parka.test', '12345'],
    ['nothing typed', ' ', ' '],
  ])('asks to correct %s without calling the server', async (_, mail, pass) => {
    const login = serveLogin();

    await signInWith(mail, pass);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Popraw dane logowania');
    expect(alert).toHaveTextContent('SIGN_IN_INVALID_INPUT');
    expect(alert).toHaveTextContent('min. 6 znaków');
    expect(retry()).not.toBeInTheDocument();
    expect(login.attempts).toBe(0);
  });

  it('accepts a password of exactly six characters', async () => {
    const login = serveLogin();

    await signInWith('ada@parka.test', '123456');

    await screen.findByText('Błędny e-mail lub hasło.');
    expect(login.attempts).toBe(1);
  });

  it('explains a wrong password with a code and a way back', async () => {
    serveLogin();

    await signInWith('ada@parka.test', 'wrong-pass');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się zalogować');
    expect(alert).toHaveTextContent('SIGN_IN_REJECTED');
    expect(alert).toHaveTextContent('Błędny e-mail lub hasło.');
    expect(screen.getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(push).not.toHaveBeenCalled();
  });

  it('keeps what was typed after a refusal', async () => {
    serveLogin();

    await signInWith('ada@parka.test', 'wrong-pass');
    await screen.findByRole('alert');

    expect(screen.getByLabelText('E-mail')).toHaveValue('ada@parka.test');
    expect(screen.getByLabelText('Hasło')).toHaveValue('wrong-pass');
  });

  it('retries from the error with the corrected password', async () => {
    serveLogin();
    const user = await signInWith('ada@parka.test', 'wrong-pass');
    await screen.findByRole('alert');

    await user.clear(screen.getByLabelText('Hasło'));
    await user.type(screen.getByLabelText('Hasło'), 'secret1');
    await user.click(retry()!);

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('drops the validation message once the input is valid', async () => {
    serveLogin();
    const user = await signInWith('nope', '123');
    expect(screen.getByRole('alert')).toBeVisible();

    await user.type(screen.getByLabelText('E-mail'), '@parka.test');
    await user.type(screen.getByLabelText('Hasło'), '456789');
    await submit(user);

    await screen.findByText('Błędny e-mail lub hasło.');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.queryByText('Popraw dane logowania')).not.toBeInTheDocument();
  });

  it('locks the button while waiting for the answer', async () => {
    const login = serveLogin({ held: true });

    await signInWith('ada@parka.test', 'secret1');

    const busy = screen.getByRole('button', { name: 'Chwila…' });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute('aria-busy', 'true');

    login.release();
    await waitFor(() => expect(push).toHaveBeenCalled());
  });

  it('asks the server once when Enter is pressed twice', async () => {
    const login = serveLogin({ held: true });
    const user = open();

    await fill(user, 'ada@parka.test', 'secret1{Enter}{Enter}');
    login.release();

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(login.attempts).toBe(1);
  });

  it('reports an unreachable server and recovers on retry', async () => {
    answerLogin(() => HttpResponse.error());
    const user = await signInWith('ada@parka.test', 'secret1');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Brak połączenia z serwerem.',
    );

    serveLogin();
    await user.click(retry()!);

    await waitFor(() => expect(push).toHaveBeenCalled());
  });

  it.each([
    [401, 'Confirm your email before signing in', 'Potwierdź adres e-mail'],
    [409, 'You can be signed in to 5 accounts at most', 'na 5 kontach'],
    [429, 'Too many attempts. Try again in a few minutes', 'Zbyt wiele prób'],
    [500, 'Internal Server Error', 'Serwer odrzucił żądanie.'],
  ])('explains a %i refusal in Polish', async (code, message, text) => {
    answerLogin(() => HttpResponse.json({ code, message }));

    await signInWith('ada@parka.test', 'secret1');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(text);
    expect(alert).not.toHaveTextContent(message);
  });

  it('asks to correct a field spoiled before the retry', async () => {
    const login = serveLogin();
    const user = await signInWith('ada@parka.test', 'wrong-pass');
    await screen.findByRole('alert');

    await user.clear(screen.getByLabelText('Hasło'));
    await user.click(retry()!);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'SIGN_IN_INVALID_INPUT',
    );
    expect(login.attempts).toBe(1);
  });

  it('shows a generic reason when the server names none', async () => {
    answerLogin(() => HttpResponse.json({ code: 303, location: '/' }));

    await signInWith('ada@parka.test', 'secret1');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Serwer odrzucił żądanie. Spróbuj ponownie.',
    );
  });
});
