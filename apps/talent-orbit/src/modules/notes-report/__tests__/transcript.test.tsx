import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { TranscriptMain } from '../presentation/transcript-main';

describe('Interview transcript page', () => {
  it('takes an uploaded transcript file', async () => {
    const user = userEvent.setup();
    render(<TranscriptMain />);
    const input = screen.getByLabelText<HTMLInputElement>(/Upload file/);
    const file = new File(['Q and A'], 'interview.txt', {
      type: 'text/plain',
    });

    await user.upload(input, file);

    expect(input.files?.[0]).toBe(file);
  });

  it('states the accepted formats and size limit', () => {
    render(<TranscriptMain />);

    expect(
      screen.getByText('Accepted formats: .txt, .docx, .pdf'),
    ).toBeInTheDocument();
    expect(screen.getByText('Max file size: 20 MB')).toBeInTheDocument();
  });

  it('promises the transcript stays confidential', () => {
    render(<TranscriptMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      'accessible only to authorized team members',
    );
  });

  it('moves between notes and review', () => {
    render(<TranscriptMain />);

    expect(linkTargets('Back')).toEqual(['/notes-report-notes/']);
    expect(linkTargets('Continue')).toEqual(['/notes-report-review/']);
  });
});
