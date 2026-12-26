import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { watchSubmit } from '@/__tests__/watch-submit';
import { Main } from '../presentation/main';

const PASSWORD = 'password123';

const password = () => screen.getByLabelText('Password');
const confirmation = () => screen.getByLabelText('Confirm password');
const terms = () =>
  screen.getByRole('checkbox', {
    name: 'I agree to the Terms and Privacy Policy',
  });

const register = async ({
  repeated = PASSWORD,
  agree = true,
}: { repeated?: string; agree?: boolean } = {}) => {
  const user = userEvent.setup();
  const sent = watchSubmit();
  render(<Main />);

  await user.type(screen.getByLabelText('Email'), 'new@example.com');
  await user.type(password(), PASSWORD);
  await user.type(confirmation(), repeated);
  if (agree) await user.click(terms());
  await user.click(screen.getByRole('button', { name: 'Create account' }));

  return { user, sent };
};

describe('Sign up page', () => {
  it('asks for an email and a password of at least 8 characters', () => {
    render(<Main />);

    expect(screen.getByLabelText('Email')).toBeRequired();
    for (const field of [password(), confirmation()]) {
      expect(field).toBeRequired();
      expect(field).toHaveAttribute('minlength', '8');
    }
  });

  it('sends the account details when everything is filled in', async () => {
    const { sent } = await register();

    expect(sent.current).toMatchObject({
      email: 'new@example.com',
      password: PASSWORD,
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('stops passwords that differ', async () => {
    const { sent } = await register({ repeated: 'different456' });

    expect(sent.current).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Passwords do not match.',
    );
  });

  it('stops when the terms are not accepted', async () => {
    const { sent } = await register({ agree: false });

    expect(sent.current).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'You must agree to the Terms and Privacy Policy.',
    );
  });

  it('clears the error once the form is fixed and sent again', async () => {
    const { user, sent } = await register({ agree: false });

    await user.click(terms());
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(sent.current).not.toBeNull();
  });

  it('reveals and hides both password fields together', async () => {
    const user = userEvent.setup();
    render(<Main />);

    await user.click(screen.getByRole('button', { name: 'Show' }));
    expect(password()).toHaveAttribute('type', 'text');
    expect(confirmation()).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide' }));

    expect(password()).toHaveAttribute('type', 'password');
    expect(confirmation()).toHaveAttribute('type', 'password');
  });

  it('offers single sign-on with Google without filling the form', async () => {
    const user = userEvent.setup();
    const sent = watchSubmit();
    render(<Main />);

    await user.click(screen.getByRole('button', { name: 'Sign up with SSO' }));

    expect(sent.current).toEqual({ provider: 'google' });
  });

  it('links back to sign in', () => {
    render(<Main />);

    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in/',
    );
  });

  it('marks what is required and leaves the full name optional', () => {
    render(<Main />);
    const mark = (label: string) =>
      screen.getByText(label).querySelector('[aria-hidden="true"]');

    for (const label of [
      'Email',
      'Password',
      'Confirm password',
      'I agree to the Terms and Privacy Policy',
    ])
      expect(mark(label)).toBeInTheDocument();
    expect(mark('Full name')).not.toBeInTheDocument();
    expect(terms()).toHaveAttribute('aria-required', 'true');
  });
});
