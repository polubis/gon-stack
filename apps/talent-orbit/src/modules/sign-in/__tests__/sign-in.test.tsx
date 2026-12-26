import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { watchSubmit } from '@/__tests__/watch-submit';
import { Main } from '../presentation/main';

describe('Sign in page', () => {
  it('welcomes the user with a titled page', () => {
    render(<Main />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Welcome back' }),
    ).toBeInTheDocument();
  });

  it('asks for required email and password', () => {
    render(<Main />);

    expect(screen.getByLabelText('Email')).toBeRequired();
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toBeRequired();
  });

  it('hides the password at start', () => {
    render(<Main />);

    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'type',
      'password',
    );
    expect(screen.getByRole('button', { name: 'Show' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('reveals the password on request', async () => {
    const user = userEvent.setup();
    render(<Main />);

    await user.click(screen.getByRole('button', { name: 'Show' }));

    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('hides the password again after second toggle', async () => {
    const user = userEvent.setup();
    render(<Main />);

    await user.click(screen.getByRole('button', { name: 'Show' }));
    await user.click(screen.getByRole('button', { name: 'Hide' }));

    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'type',
      'password',
    );
  });

  it('keeps typed password when it is revealed', async () => {
    const user = userEvent.setup();
    render(<Main />);

    await user.type(screen.getByLabelText('Password'), 's3cret');
    await user.click(screen.getByRole('button', { name: 'Show' }));

    expect(screen.getByLabelText('Password')).toHaveValue('s3cret');
  });

  it('offers staying signed in, off by default', async () => {
    const user = userEvent.setup();
    render(<Main />);
    const keep = screen.getByRole('checkbox', { name: 'Keep me signed in' });

    expect(keep).not.toBeChecked();
    await user.click(keep);
    expect(keep).toBeChecked();
  });

  it('sends the typed credentials', async () => {
    const user = userEvent.setup();
    const sent = watchSubmit();
    render(<Main />);

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 's3cret');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(sent.current).toEqual({
      email: 'jane@example.com',
      password: 's3cret',
    });
  });

  it('sends nothing while the fields are empty', async () => {
    const user = userEvent.setup();
    const sent = watchSubmit();
    render(<Main />);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(sent.current).toBeNull();
  });

  it('signs in with Google without filling the form', async () => {
    const user = userEvent.setup();
    const sent = watchSubmit();
    render(<Main />);

    await user.click(screen.getByRole('button', { name: 'Sign in with SSO' }));

    expect(sent.current).toEqual({ provider: 'google' });
  });

  it('links to account creation and password recovery', () => {
    render(<Main />);

    expect(screen.getByRole('link', { name: 'Create one' })).toHaveAttribute(
      'href',
      '/sign-up/',
    );
    expect(
      screen.getByRole('link', { name: 'Forgot password?' }),
    ).toBeInTheDocument();
  });

  it('marks the email and password as required', () => {
    render(<Main />);

    for (const label of ['Email', 'Password'])
      expect(
        screen.getByText(label).querySelector('[aria-hidden="true"]'),
      ).toBeInTheDocument();
  });
});
