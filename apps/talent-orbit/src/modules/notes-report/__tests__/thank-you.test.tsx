import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ThankYouMain } from '../presentation/thank-you-main';

describe('Thank you page', () => {
  it('tells the candidate the attempt is closed', () => {
    render(<ThankYouMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Thank you!' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Your attempt is closed.')).toBeInTheDocument();
  });

  it('promises no scores or private reports', () => {
    render(<ThankYouMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      'we do not display scores or share private reports',
    );
  });

  it('exits to the start page', () => {
    render(<ThankYouMain />);

    expect(linkTargets('Exit')).toEqual(['/']);
  });
});
