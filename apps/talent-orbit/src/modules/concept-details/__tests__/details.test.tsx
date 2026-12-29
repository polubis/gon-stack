import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { Main } from '../presentation/main';

describe('Concept page', () => {
  it('names the concept and leads back to its bank', () => {
    render(<Main />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'State Management' }),
    ).toBeInTheDocument();
    expect(linkTargets('Back')).toEqual([
      '/knowledge-bank/frontend-engineering/',
    ]);
  });

  it('confirms the concept was added and lets the user dismiss it', () => {
    render(<Main />);

    expect(screen.getByText('Concept added')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeEnabled();
  });

  it('shows where the concept sits in the bank', () => {
    render(<Main />);

    expect(screen.getByRole('main')).toHaveTextContent(
      'Frontend Engineering/React',
    );
    expect(linkTargets('Frontend Engineering')).toEqual([
      '/knowledge-bank/frontend-engineering/',
    ]);
  });

  it('lists the child concepts with their count', () => {
    render(<Main />);

    expect(
      screen.getByRole('heading', { name: 'Child concepts (2)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Hooks/ })).toHaveTextContent('5');
    expect(
      screen.getByRole('link', { name: /Component Lifecycle/ }),
    ).toHaveTextContent('3');
  });

  it('describes difficulty and tags', () => {
    render(<Main />);

    expect(screen.getByRole('main')).toHaveTextContent(
      /DifficultyIntermediateTagsReactState/,
    );
  });

  it('offers editing and more options', () => {
    render(<Main />);

    expect(
      screen.getAllByRole('button', { name: 'Edit concept' })[0],
    ).toBeEnabled();
    expect(screen.getByRole('button', { name: 'More options' })).toBeEnabled();
  });
});
