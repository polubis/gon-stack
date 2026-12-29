import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ReviewMain } from '../presentation/review-main';

describe('Review submission page', () => {
  it('previews the notes and the transcript', () => {
    render(<ReviewMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      /component lifecycle.*1,243 characters.*virtual DOM.*3,856 characters/s,
    );
  });

  it('lets each part be edited', () => {
    render(<ReviewMain />);

    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(2);
  });

  it('keeps the input away from the candidate', () => {
    render(<ReviewMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      'They will not be shared with the candidate.',
    );
  });

  it('goes back to the transcript or generates the report', () => {
    render(<ReviewMain />);

    expect(linkTargets('Back to exam')).toEqual(['/notes-report-transcript/']);
    expect(linkTargets('Accept & generate report')).toEqual([
      '/notes-report-report/',
    ]);
  });
});
