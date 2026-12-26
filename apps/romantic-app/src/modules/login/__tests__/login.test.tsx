import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { captureSubmits } from '@/__tests__/capture-submit';
import { Module } from '@/core/modules/login';

const open = () => {
  render(<Module />);

  return { user: userEvent.setup(), submits: captureSubmits() };
};

const logIn = () => screen.getByRole('button', { name: 'Log in' });

describe('log in page', () => {
  it('sends email and password', async () => {
    const { user, submits } = open();

    await user.type(screen.getByLabelText('Email'), 'sam@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret-pass');
    await user.click(logIn());

    expect(submits).toEqual([
      {
        action: '/api/auth/login',
        fields: { email: 'sam@example.com', password: 'secret-pass' },
      },
    ]);
  });

  it('keeps an incomplete form on the page', async () => {
    const { user, submits } = open();

    await user.type(screen.getByLabelText('Email'), 'sam@example.com');
    await user.click(logIn());

    expect(submits).toEqual([]);
  });

  it('starts Google sign in without credentials', async () => {
    const { user, submits } = open();

    await user.click(
      screen.getByRole('button', { name: 'Continue with Google' }),
    );

    expect(submits).toEqual([
      { action: '/api/auth/login', fields: { provider: 'google' } },
    ]);
  });

  it('is usable by keyboard alone', async () => {
    const { user, submits } = open();

    await user.tab();
    await user.tab();
    await user.keyboard('sam@example.com');
    await user.tab();
    await user.keyboard('secret-pass{Enter}');

    expect(submits).toHaveLength(1);
  });

  it('links to account creation', () => {
    open();

    expect(
      screen.getByRole('link', { name: 'Create account' }),
    ).toHaveAttribute('href', '/register');
  });

  it('marks every field as required', () => {
    open();

    for (const label of ['Email', 'Password']) {
      expect(screen.getByLabelText(label)).toBeRequired();
      expect(
        screen.getByText(label).querySelector('[aria-hidden="true"]'),
      ).toBeInTheDocument();
    }
  });
});
