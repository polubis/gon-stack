import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ReviewMain } from '../presentation/review-main';

describe('Review test page', () => {
  it('sums up name, question count and total time', () => {
    render(<ReviewMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      /Frontend Core Interview.*Questions3Total time10 min/,
    );
  });

  it('lists the questions in order with their time', () => {
    render(<ReviewMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      /1Which hook stores local state\?2 min2What does useMemo do\?3 min3When does useEffect run\?5 min/,
    );
  });

  it('goes back to arranging or creates the test', () => {
    render(<ReviewMain />);

    expect(linkTargets('Back')).toEqual(['/tests-arrange/']);
    expect(linkTargets('Create test')).toEqual(['/tests-detail/']);
  });
});
