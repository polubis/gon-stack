import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { DetailMain } from '../presentation/detail-main';

describe('Test details page', () => {
  it('announces the test was created', () => {
    render(<DetailMain />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Test created successfully',
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeEnabled();
  });

  it('shows the test size and its questions', () => {
    render(<DetailMain />);

    expect(
      screen.getByRole('heading', { name: 'Frontend Core Interview' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent(
      /3Questions10 minTotal time/,
    );
    expect(screen.getByRole('main')).toHaveTextContent(
      /Which hook stores local state\?2 min.*When does useEffect run\?5 min/,
    );
  });

  it('leads to editing or back to the library', () => {
    render(<DetailMain />);

    expect(linkTargets('Edit test')).toEqual(['/tests-name/']);
    expect(linkTargets('Back')).toEqual(['/tests/']);
  });
});
