import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthScreen } from '../presentation/auth-screen';

type Props = Parameters<typeof AuthScreen>[0];

const PROPS: Props = {
  title: 'Konto',
  intro: 'Wpisz dane.',
  submitLabel: 'Dalej',
  password: { autoComplete: 'current-password' },
  errors: {
    invalidInput: { title: 'Popraw dane', code: 'FORM_INVALID_INPUT' },
    rejected: { title: 'Odmowa', code: 'FORM_REJECTED' },
  },
  pending: false,
  submitError: null,
  redirected: false,
  onSubmit: () => undefined,
  footer: null,
};

const open = (props: Partial<Props> = {}) => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  const view = render(<AuthScreen {...PROPS} onSubmit={onSubmit} {...props} />);
  return {
    user,
    onSubmit,
    email: screen.getByLabelText('E-mail'),
    password: screen.getByLabelText('Hasło'),
    refuse: (submitError: string) =>
      view.rerender(
        <AuthScreen
          {...PROPS}
          onSubmit={onSubmit}
          {...props}
          submitError={submitError}
        />,
      ),
  };
};

const submit = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Dalej' }));

const retry = () => screen.queryByRole('button', { name: 'Spróbuj ponownie' });

describe('e-mail and password form', () => {
  it('starts empty with both fields required and nothing reported', () => {
    const { email, password } = open();

    expect(email).toHaveValue('');
    expect(password).toHaveValue('');
    expect(email).toBeRequired();
    expect(password).toBeRequired();
    expect(email).toHaveAttribute('autocomplete', 'email');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps social providers disabled as coming soon', () => {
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

  it.each([
    ['an e-mail without @', 'ada.parka.test', 'secret1'],
    ['a five character password', 'ada@parka.test', '12345'],
    ['nothing typed', ' ', ' '],
  ])('asks to correct %s without sending', async (_, mail, pass) => {
    const { user, email, password, onSubmit } = open();

    await user.type(email, mail);
    await user.type(password, pass);
    await submit(user);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Popraw dane');
    expect(alert).toHaveTextContent('FORM_INVALID_INPUT');
    expect(alert).toHaveTextContent('min. 6 znaków');
    expect(retry()).not.toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends once the input becomes valid and drops the message', async () => {
    const { user, email, password, onSubmit } = open();
    await user.type(email, 'ada');
    await user.type(password, '123');
    await submit(user);

    await user.type(email, '@parka.test');
    await user.type(password, '456');
    await submit(user);

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'ada@parka.test',
      password: '123456',
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('asks to correct a field spoiled before the retry', async () => {
    const { user, email, password, onSubmit, refuse } = open();
    await user.type(email, 'ada@parka.test');
    await user.type(password, 'secret1');
    await submit(user);
    refuse('Nie tym razem.');

    await user.clear(password);
    await user.click(retry()!);

    expect(screen.getByRole('alert')).toHaveTextContent('FORM_INVALID_INPUT');
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});
