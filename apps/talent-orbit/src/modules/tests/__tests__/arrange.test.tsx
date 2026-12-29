import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ArrangeMain } from '../presentation/arrange-main';

describe('Arrange test page', () => {
  it('lists the questions in order', () => {
    render(<ArrangeMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      /1Which hook stores local state\?.*2What does useMemo do\?.*3When does useEffect run\?/,
    );
  });

  it('adds the question times up to the total', () => {
    render(<ArrangeMain />);

    const minutes = screen
      .getAllByRole('button', { name: /^\d+ min$/ })
      .map((button) => Number.parseInt(button.textContent, 10));

    expect(minutes).toEqual([2, 3, 5]);
    expect(screen.getByRole('main')).toHaveTextContent('Total time10 min');
  });

  it('moves between picking and reviewing', () => {
    render(<ArrangeMain />);

    expect(linkTargets('Back')).toEqual(['/tests-select-questions/']);
    expect(linkTargets('Continue')).toEqual(['/tests-review/']);
  });
});
