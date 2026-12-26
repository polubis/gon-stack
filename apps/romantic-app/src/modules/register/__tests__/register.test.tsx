import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { captureSubmits } from '@/__tests__/capture-submit';
import { Module } from '@/core/modules/register';

const open = () => {
  render(<Module />);

  return { user: userEvent.setup(), submits: captureSubmits() };
};

const fill = async (
  user: ReturnType<typeof userEvent.setup>,
  password: string,
) => {
  await user.type(screen.getByLabelText('Email'), 'sam@example.com');
  await user.type(screen.getByLabelText('Password'), password);
  await user.type(screen.getByLabelText('Confirm password'), password);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
};

describe('create account page', () => {
  it('sends the new email and password once', async () => {
    const { user, submits } = open();

    await fill(user, 'long-enough');

    expect(submits).toEqual([
      {
        action: '/api/auth/register',
        fields: { email: 'sam@example.com', password: 'long-enough' },
      },
    ]);
  });

  it('does not send an empty form', async () => {
    const { user, submits } = open();

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(submits).toEqual([]);
  });

  it('asks for at least 8 password characters', () => {
    open();

    expect(screen.getByLabelText('Password')).toHaveAttribute('minlength', '8');
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute(
      'minlength',
      '8',
    );
  });

  it('links back to log in', () => {
    open();

    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('marks every field as required', () => {
    open();

    for (const label of ['Email', 'Password', 'Confirm password']) {
      expect(screen.getByLabelText(label)).toBeRequired();
      expect(
        screen.getByText(label).querySelector('[aria-hidden="true"]'),
      ).toBeInTheDocument();
    }
  });
});
