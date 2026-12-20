import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CreateMain } from '../presentation/create-main';

describe('Create organization page', () => {
  it('titles the page with one headline', () => {
    render(<CreateMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Create organization' }),
    ).toBeInTheDocument();
  });

  it('asks for a name and a description', () => {
    render(<CreateMain />);

    expect(screen.getByLabelText('Name')).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Description').tagName).toBe('TEXTAREA');
  });

  it('lets the user rewrite the name', async () => {
    const user = userEvent.setup();
    render(<CreateMain />);
    const name = screen.getByLabelText('Name');

    await user.clear(name);
    await user.type(name, 'Northstar');

    expect(name).toHaveValue('Northstar');
  });

  it('shows the owner as an anonymous identity', () => {
    render(<CreateMain />);

    expect(screen.getByText('Team Orbit')).toBeInTheDocument();
    expect(screen.getByText('Anonymous identity')).toBeInTheDocument();
  });

  it('goes back to the organizations', () => {
    render(<CreateMain />);

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/organization/',
    );
  });

  it('offers creating the organization', () => {
    render(<CreateMain />);

    expect(
      screen.getByRole('button', { name: 'Create organization' }),
    ).toHaveAttribute('type', 'submit');
  });
});
