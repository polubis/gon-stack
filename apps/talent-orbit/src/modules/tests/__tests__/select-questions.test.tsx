import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { SelectQuestionsMain } from '../presentation/select-questions-main';

const boxes = (name: string) => screen.getAllByRole('checkbox', { name });

describe('Select questions page', () => {
  it('preselects three of the four questions', () => {
    render(<SelectQuestionsMain />);

    for (const name of [
      'HTML Fundamentals',
      'JavaScript Variables',
      'CSS Flexbox',
    ]) {
      for (const box of boxes(name)) expect(box).toBeChecked();
    }
    for (const box of boxes('React Components')) expect(box).not.toBeChecked();
  });

  it('lets the author tick and untick a question with Space', async () => {
    const user = userEvent.setup();
    render(<SelectQuestionsMain />);
    const [box] = boxes('React Components');

    box.focus();
    await user.keyboard(' ');

    expect(box).toBeChecked();
    await user.keyboard(' ');
    expect(box).not.toBeChecked();
  });

  it('starts with all question types shown', () => {
    render(<SelectQuestionsMain />);

    expect(screen.getByRole('button', { pressed: true })).toHaveTextContent(
      'All types',
    );
  });

  it('counts the picked questions on the way to arranging', () => {
    render(<SelectQuestionsMain />);

    expect(linkTargets('Continue (3)')).toEqual(['/tests-arrange/']);
  });

  it('goes back to naming the test', () => {
    render(<SelectQuestionsMain />);

    expect(linkTargets('Back')).toEqual(['/tests-name/']);
  });
});
