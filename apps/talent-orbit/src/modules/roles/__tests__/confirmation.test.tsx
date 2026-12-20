import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ConfirmationMain } from '../presentation/confirmation-main';

describe('Role confirmation page', () => {
  it('confirms the role was updated', () => {
    render(<ConfirmationMain />);

    expect(screen.getByText('Role updated')).toBeInTheDocument();
    expect(
      screen.getByText("The user's role has been updated successfully."),
    ).toBeInTheDocument();
  });

  it('shows who got which role', () => {
    render(<ConfirmationMain />);

    expect(screen.getByText('USER-1842')).toBeInTheDocument();
    expect(screen.getByText('Interviewer')).toBeInTheDocument();
  });

  it('says the change is recorded without identities', () => {
    render(<ConfirmationMain />);

    expect(screen.getByText('Recorded anonymously')).toBeInTheDocument();
  });

  it('finishes back on the users list', () => {
    render(<ConfirmationMain />);

    expect(screen.getByRole('link', { name: 'Done' })).toHaveAttribute(
      'href',
      '/roles/',
    );
  });
});
