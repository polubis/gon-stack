import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ListMain } from '../presentation/list-main';

describe('Exam list page', () => {
  it('titles the page with one headline', () => {
    render(<ListMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Exams' }),
    ).toBeInTheDocument();
  });

  it('lists every exam with date, candidates and status', () => {
    render(<ListMain />);

    const card = screen.getByRole('link', {
      name: /Frontend Team Interview/,
    });

    expect(card).toHaveAttribute('href', '/exams-detail/');
    expect(card).toHaveTextContent('May 28, 2025 · 10:00 AM');
    expect(card).toHaveTextContent('8 candidates');
    expect(card).toHaveTextContent('Upcoming');
    expect(
      screen.getByRole('link', { name: /React Developer Hiring Test/ }),
    ).toHaveTextContent('12 candidates');
    expect(
      screen.getByRole('link', { name: /UI Developer Assessment/ }),
    ).toHaveTextContent('6 candidates');
  });

  it('starts with the upcoming tab pressed', () => {
    render(<ListMain />);

    expect(screen.getByRole('button', { name: 'Upcoming' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Live' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Closed' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('offers creating a new exam from the test chooser', () => {
    render(<ListMain />);

    const links = screen.getAllByRole('link', { name: 'New exam' });

    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute('href', '/exams-choose-test/');
    }
  });

  it('keeps the exam cards in the main landmark', () => {
    render(<ListMain />);

    expect(
      within(screen.getByRole('main')).getByRole('link', {
        name: /Frontend Team Interview/,
      }),
    ).toBeInTheDocument();
  });
});
