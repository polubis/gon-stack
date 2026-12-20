import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { QuestionMain } from '../presentation/question-main';

describe('Exam question page', () => {
  it('shows the question and the progress', () => {
    render(<QuestionMain />);

    expect(
      screen.getByRole('heading', { name: 'Which hook stores local state?' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Question 1 of 3')).toBeInTheDocument();
  });

  it('offers four answers to choose from', () => {
    render(<QuestionMain />);

    expect(screen.getAllByRole('radio').length).toBeGreaterThanOrEqual(4);
    expect(
      screen.getAllByRole('radio', { name: /useContext/ }).length,
    ).toBeGreaterThan(0);
  });

  it('starts with no answer selected', () => {
    render(<QuestionMain />);

    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).not.toBeChecked();
    }
  });

  it('selects one answer at a time', async () => {
    const user = userEvent.setup();
    render(<QuestionMain />);
    const [first, second] = screen.getAllByRole('radio');

    await user.click(first);
    await user.click(second);

    expect(first).not.toBeChecked();
    expect(second).toBeChecked();
  });

  it('shows the time left', () => {
    render(<QuestionMain />);

    expect(screen.getByText('29:45')).toBeInTheDocument();
  });

  it('goes back to the join page', () => {
    render(<QuestionMain />);

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/exams-join/',
    );
  });

  it('submits to the confirmation page', () => {
    render(<QuestionMain />);

    expect(screen.getByRole('link', { name: 'Submit answer' })).toHaveAttribute(
      'href',
      '/exams-submitted/',
    );
  });
});
