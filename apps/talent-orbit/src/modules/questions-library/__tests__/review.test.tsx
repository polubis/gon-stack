import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ReviewMain } from '../presentation/review-main';

describe('Review question page', () => {
  it('sums up concept, type and question', () => {
    render(<ReviewMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      /ConceptReactTypeSingle choice.*Which hook stores local state\?/,
    );
  });

  it('marks only useState as the correct answer', () => {
    render(<ReviewMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      /AuseStateCorrect answerBuseMemoCuseEffectDuseRef/,
    );
  });

  it('goes back to compose or publishes to the details', () => {
    render(<ReviewMain />);

    expect(linkTargets('Back')).toEqual(['/questions-library-compose/']);
    expect(linkTargets('Publish question')).toEqual([
      '/questions-library-detail/',
    ]);
  });
});
