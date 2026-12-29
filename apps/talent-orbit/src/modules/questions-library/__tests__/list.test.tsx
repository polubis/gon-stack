import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ListMain } from '../presentation/list-main';

describe('Questions library page', () => {
  it('titles the page with one headline', () => {
    render(<ListMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Questions library' }),
    ).toBeInTheDocument();
  });

  it('opens a question showing its type and linked concept', () => {
    render(<ListMain />);

    const question = screen.getByRole('link', {
      name: /ARIA roles and semantics/,
    });

    expect(question).toHaveAttribute('href', '/questions-library-detail/');
    expect(question).toHaveTextContent('Multiple choice');
    expect(question).toHaveTextContent('Accessibility');
  });

  it('starts with every question type shown', () => {
    render(<ListMain />);

    expect(screen.getByRole('button', { pressed: true })).toHaveTextContent(
      'All types',
    );
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(4);
  });

  it('offers composing a new question', () => {
    render(<ListMain />);

    expect(linkTargets('New question')).toEqual([
      '/questions-library-compose/',
    ]);
  });

  it('marks questions as the current area in the menu', () => {
    render(<ListMain />);
    const menu = screen.getByRole('navigation', { name: 'Talent Orbit' });

    expect(
      within(menu).getByRole('link', { current: 'page' }),
    ).toHaveTextContent('Questions');
  });
});
