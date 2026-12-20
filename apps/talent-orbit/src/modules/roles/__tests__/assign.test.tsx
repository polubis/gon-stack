import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { AssignMain } from '../presentation/assign-main';

describe('Assign role page', () => {
  it('names the user whose role changes', () => {
    render(<AssignMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Assign role' }),
    ).toBeInTheDocument();
    expect(screen.getByText('USER-1842')).toBeInTheDocument();
  });

  it('offers the four roles as one choice group', () => {
    render(<AssignMain />);

    const group = screen.getByRole('radiogroup', { name: 'Assign role' });

    expect(within(group).getAllByRole('radio')).toHaveLength(4);
  });

  it('marks the role the user has now', () => {
    render(<AssignMain />);

    expect(screen.getByRole('radio', { name: /Candidate/ })).toHaveTextContent(
      'Current',
    );
    expect(
      screen.getByRole('radio', { name: /Recruiter/ }),
    ).not.toHaveTextContent('Current');
  });

  it('warns that admin gets full access', () => {
    render(<AssignMain />);

    expect(screen.getByRole('radio', { name: /Admin/ })).toHaveTextContent(
      'Full platform access',
    );
  });

  it('keeps one role selected at a time', async () => {
    const user = userEvent.setup();
    render(<AssignMain />);

    expect(screen.getByRole('radio', { name: /Interviewer/ })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: /Recruiter/ }));

    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
  });

  it('goes back to the users list', () => {
    render(<AssignMain />);

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/roles/',
    );
  });

  it('offers saving the role', () => {
    render(<AssignMain />);

    expect(screen.getByRole('button', { name: 'Save role' })).toBeEnabled();
  });
});
