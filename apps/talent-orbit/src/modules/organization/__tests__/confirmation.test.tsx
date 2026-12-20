import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ConfirmationMain } from '../presentation/confirmation-main';

describe('Sharing confirmation page', () => {
  it('confirms the resource is shared', () => {
    render(<ConfirmationMain />);

    expect(screen.getByText('Shared successfully')).toBeInTheDocument();
    expect(
      screen.getByText('This resource is now shared with Orbit Labs.'),
    ).toBeInTheDocument();
  });

  it('names the resource and who can use it', () => {
    render(<ConfirmationMain />);

    expect(screen.getByText('Frontend Engineering')).toBeInTheDocument();
    expect(screen.getByText('Knowledge bank')).toBeInTheDocument();
    expect(screen.getByText('Shared with members')).toBeInTheDocument();
  });

  it('goes back to the shared resources', () => {
    render(<ConfirmationMain />);

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/organization-shared/',
    );
  });

  it('offers opening the resource and stopping the share', () => {
    render(<ConfirmationMain />);

    expect(
      screen.getByRole('link', { name: 'Open resource' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Stop sharing' }),
    ).toBeInTheDocument();
  });

  it('lets the user dismiss the success banner by keyboard', async () => {
    const user = userEvent.setup();
    render(<ConfirmationMain />);

    const dismiss = screen.getByRole('button', { name: 'Dismiss' });

    for (
      let stops = 0;
      stops < 10 && document.activeElement !== dismiss;
      stops++
    )
      await user.tab();

    expect(dismiss).toHaveFocus();
  });
});
