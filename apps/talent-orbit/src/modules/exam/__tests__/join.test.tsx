import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { JoinMain } from '../presentation/join-main';

describe('Exam join page', () => {
  it('asks to join with a password', () => {
    render(<JoinMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Join exam' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/)).toHaveAttribute(
      'type',
      'password',
    );
  });

  it('recognizes the exam link', () => {
    render(<JoinMain />);

    expect(screen.getByText('Exam link recognized')).toBeInTheDocument();
    expect(screen.getByText('Frontend Candidate Session')).toBeInTheDocument();
  });

  it('promises anonymity and no account', () => {
    render(<JoinMain />);

    expect(screen.getAllByText('No account required').length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText('Your identity stays private')).toBeInTheDocument();
    expect(
      screen.getByText('Your responses are submitted anonymously.'),
    ).toBeInTheDocument();
  });

  it('lets the candidate type a password', async () => {
    const user = userEvent.setup();
    render(<JoinMain />);
    const input = screen.getByLabelText(/Password/);

    await user.clear(input);
    await user.type(input, 'secret');

    expect(input).toHaveValue('secret');
  });

  it('continues to the first question', () => {
    render(<JoinMain />);

    expect(screen.getByRole('link', { name: 'Join exam' })).toHaveAttribute(
      'href',
      '/exams-question/',
    );
  });

  it('names the show password button', () => {
    render(<JoinMain />);

    expect(screen.getByRole('button', { name: 'Show' })).toBeInTheDocument();
  });
});
