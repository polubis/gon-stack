import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ListMain } from '../presentation/list-main';

describe('Roles list page', () => {
  it('lists the users as one choice group', () => {
    render(<ListMain />);

    const group = screen.getByRole('radiogroup', { name: 'Users' });

    expect(within(group).getAllByRole('radio')).toHaveLength(4);
  });

  it('shows role and status of every user', () => {
    render(<ListMain />);

    const admin = screen.getByRole('radio', { name: /USER-4550/ });

    expect(admin).toHaveTextContent('Admin');
    expect(admin).toHaveTextContent('Invited');
  });

  it('starts with the first user selected', () => {
    render(<ListMain />);

    expect(screen.getByRole('radio', { name: /USER-1842/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /USER-2071/ })).not.toBeChecked();
  });

  it('opens role assignment for a user', () => {
    render(<ListMain />);

    expect(screen.getByRole('radio', { name: /USER-2071/ })).toHaveAttribute(
      'href',
      '/roles-assign/',
    );
  });

  it('names the columns', () => {
    render(<ListMain />);

    for (const column of ['User', 'Role', 'Status']) {
      expect(screen.getAllByText(column).length).toBeGreaterThan(0);
    }
  });
});
