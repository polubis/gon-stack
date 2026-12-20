import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SubmittedMain } from '../presentation/submitted-main';

describe('Exam submitted page', () => {
  it('confirms the attempt is closed', () => {
    render(<SubmittedMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Attempt submitted' }),
    ).toBeInTheDocument();
    expect(screen.getByText('This attempt is now closed.')).toBeInTheDocument();
  });

  it('gives an anonymous attempt id', () => {
    render(<SubmittedMain />);

    expect(screen.getByText('Anonymous attempt ID')).toBeInTheDocument();
    expect(screen.getByText('TO-EXM-7F2A-K9Q1')).toBeInTheDocument();
  });

  it('finishes back on the exam details', () => {
    render(<SubmittedMain />);

    expect(screen.getByRole('link', { name: 'Done' })).toHaveAttribute(
      'href',
      '/exams-detail/',
    );
  });
});
