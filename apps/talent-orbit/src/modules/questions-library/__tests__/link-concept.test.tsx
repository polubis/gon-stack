import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { LinkConceptMain } from '../presentation/link-concept-main';

const groups = () =>
  screen.getAllByRole('radiogroup', { name: 'Select concept' });

describe('Link concept page', () => {
  it('offers concepts as a named choice group', () => {
    render(<LinkConceptMain />);

    for (const concept of [
      'React',
      'Accessibility',
      'Performance',
      'State Management',
    ]) {
      for (const group of groups()) {
        expect(
          within(group).getByRole('radio', { name: concept }),
        ).toBeInTheDocument();
      }
    }
  });

  it('preselects React and nothing else', () => {
    render(<LinkConceptMain />);

    for (const group of groups()) {
      expect(
        within(group).getByRole('radio', { checked: true }),
      ).toHaveTextContent('React');
    }
  });

  it('shows the bank the concepts come from', () => {
    render(<LinkConceptMain />);

    expect(
      screen.getAllByRole('button', { name: 'Frontend Engineering' })[0],
    ).toBeEnabled();
  });

  it('moves between the library and the type step', () => {
    render(<LinkConceptMain />);

    expect(linkTargets('Back')).toEqual(['/questions-library/']);
    expect(linkTargets('Continue')).toEqual([
      '/questions-library-choose-type/',
    ]);
  });
});
