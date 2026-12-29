import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { DetailMain } from '../presentation/detail-main';

describe('Knowledge bank page', () => {
  it('names the bank and leads back to the list', () => {
    render(<DetailMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Frontend Engineering' }),
    ).toBeInTheDocument();
    expect(linkTargets('Back')).toEqual(['/knowledge-bank/']);
  });

  it('marks overview as the open tab', () => {
    render(<DetailMain />);
    const tabs = screen.getByRole('navigation', {
      name: 'Frontend Engineering',
    });

    expect(
      within(tabs).getByRole('link', { current: 'page' }),
    ).toHaveTextContent('Overview');
  });

  it('sums the bank up in numbers', () => {
    render(<DetailMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      /42Concepts128Linked nodes4Child banks2 days agoLast updated/,
    );
    expect(screen.getByRole('main')).toHaveTextContent(
      /VisibilityPrivate.*Owner.*Team Orbit/,
    );
  });

  it('opens a root concept with its child count', () => {
    render(<DetailMain />);

    const concept = screen.getByRole('link', { name: /React/ });

    expect(concept).toHaveAttribute('href', '/knowledge-bank-concept-detail/');
    expect(concept).toHaveTextContent('12');
  });

  it('offers adding a concept', () => {
    render(<DetailMain />);

    expect(screen.getByRole('button', { name: 'Add concept' })).toBeEnabled();
  });
});
