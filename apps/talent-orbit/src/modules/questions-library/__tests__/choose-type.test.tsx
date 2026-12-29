import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ChooseTypeMain } from '../presentation/choose-type-main';

const group = () => screen.getByRole('radiogroup', { name: 'Choose type' });

describe('Choose question type page', () => {
  it('explains each of the four question types', () => {
    render(<ChooseTypeMain />);

    const types = within(group()).getAllByRole('radio');

    expect(types.map((type) => type.textContent)).toEqual([
      'Single choiceOne correct answer from a list of options.',
      'Multiple choiceMultiple correct answers from a list of options.',
      'Open questionAnswer in free text with no predefined options.',
      'LinkingLink items from one list to another.',
    ]);
  });

  it('preselects single choice', () => {
    render(<ChooseTypeMain />);

    expect(
      within(group()).getByRole('radio', { checked: true }),
    ).toHaveTextContent('Single choice');
  });

  it('moves between the concept and compose steps', () => {
    render(<ChooseTypeMain />);

    expect(linkTargets('Back')).toEqual(['/questions-library-link-concept/']);
    expect(linkTargets('Continue')).toEqual(['/questions-library-compose/']);
  });
});
