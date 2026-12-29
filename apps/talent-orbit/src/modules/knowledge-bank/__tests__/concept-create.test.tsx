import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ConceptCreateMain } from '../presentation/concept-create-main';

const title = () => screen.getByRole('textbox', { name: /Title/ });
const coverage = () => screen.getByRole('textbox', { name: /Coverage/ });

describe('New concept page', () => {
  it('starts with a drafted title and coverage', () => {
    render(<ConceptCreateMain />);

    expect(title()).toHaveValue('State Management');
    expect(coverage()).toHaveValue(
      'Concepts and patterns for managing application state in React applications.',
    );
  });

  it('counts the drafted characters against the limit', () => {
    render(<ConceptCreateMain />);

    expect(screen.getByText('16/80')).toBeInTheDocument();
    expect(screen.getByText('75/300')).toBeInTheDocument();
  });

  it('stops the title at 80 characters', async () => {
    const user = userEvent.setup();
    render(<ConceptCreateMain />);

    await user.clear(title());
    await user.type(title(), 'a'.repeat(90));

    expect(title()).toHaveValue('a'.repeat(80));
  });

  it('stops the coverage at 300 characters', async () => {
    const user = userEvent.setup();
    render(<ConceptCreateMain />);

    await user.clear(coverage());
    await user.click(coverage());
    await user.paste('b'.repeat(320));

    expect(coverage()).toHaveValue('b'.repeat(300));
  });

  it('shows the chosen difficulty, parent and tags', () => {
    render(<ConceptCreateMain />);

    expect(
      screen.getByRole('button', { name: 'Intermediate' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'React' })).toBeInTheDocument();
    expect(screen.getByText('State')).toBeInTheDocument();
    expect(
      screen.getByText('Add up to 6 tags to describe this concept.'),
    ).toBeInTheDocument();
  });

  it('submits with the add concept button', () => {
    render(<ConceptCreateMain />);

    expect(screen.getByRole('button', { name: 'Add concept' })).toHaveAttribute(
      'type',
      'submit',
    );
  });

  it('puts Back first for the keyboard', async () => {
    const user = userEvent.setup();
    render(<ConceptCreateMain />);

    await user.tab();

    expect(screen.getByRole('link', { name: 'Back' })).toHaveFocus();
  });
});
