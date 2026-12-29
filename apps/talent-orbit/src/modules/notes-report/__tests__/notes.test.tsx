import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { NotesMain } from '../presentation/notes-main';

describe('Interview notes page', () => {
  it('lets the interviewer write notes over several lines', async () => {
    const user = userEvent.setup();
    render(<NotesMain />);
    const notes = screen.getByPlaceholderText(
      'Start typing your notes here...',
    );

    await user.type(notes, 'Strong basics{Enter}Slow start');

    expect(notes).toHaveValue('Strong basics\nSlow start');
  });

  it('refers to the candidate only by an anonymous id', () => {
    render(<NotesMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      'Candidate ID: CAND-7421',
    );
  });

  it('suggests strengths and concerns', () => {
    render(<NotesMain />);

    expect(screen.getAllByRole('list')).toHaveLength(2);
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });

  it('saves and continues to the transcript', () => {
    render(<NotesMain />);

    expect(linkTargets('Save & continue')).toEqual([
      '/notes-report-transcript/',
    ]);
    expect(linkTargets('Back')).toEqual(['/notes-report-thank-you/']);
  });
});
