import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { FeedbackMain } from '../presentation/feedback-main';

describe('Candidate feedback page', () => {
  it('shows the feedback to share', () => {
    render(<FeedbackMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      'You have a strong grasp of React fundamentals',
    );
    expect(screen.getByText('512 characters')).toBeInTheDocument();
  });

  it('offers editing and copying it', () => {
    render(<FeedbackMain />);

    expect(screen.getAllByRole('button', { name: 'Edit' })[0]).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Copy feedback' })).toBeEnabled();
  });

  it('returns to the report', () => {
    render(<FeedbackMain />);

    expect(linkTargets('Back to reports')).toEqual(['/notes-report-report/']);
    expect(linkTargets('Back to exam')).toEqual(['/notes-report-report/']);
  });
});
