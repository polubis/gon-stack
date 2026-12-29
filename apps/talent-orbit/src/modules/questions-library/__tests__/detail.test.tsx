import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { DetailMain } from '../presentation/detail-main';

describe('Question details page', () => {
  it('announces the question was created', () => {
    render(<DetailMain />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Question created successfully',
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeEnabled();
  });

  it('shows the question with its correct answer', () => {
    render(<DetailMain />);

    expect(
      screen.getByRole('heading', { name: 'Which hook stores local state?' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent(
      /AuseStateCorrect answerBuseMemoCuseEffectDuseRef/,
    );
  });

  it('leads to editing or back to the library', () => {
    render(<DetailMain />);

    expect(linkTargets('Edit question')).toEqual([
      '/questions-library-compose/',
    ]);
    expect(linkTargets('Back')).toEqual(['/questions-library/']);
  });
});
