import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Main } from '../presentation/main';

describe('Privacy policy page', () => {
  it('titles the document and says when it was updated', () => {
    render(<Main />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Polityka prywatności' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Ostatnia aktualizacja: \d/)).toBeInTheDocument();
  });

  it('lets visitor go back to the home page', () => {
    render(<Main />);

    expect(screen.getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('lets visitor go home through the logo', () => {
    render(<Main />);

    expect(screen.getByRole('link', { name: 'Strona główna' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('shows the policy inside the main content under one title', () => {
    render(<Main />);

    const main = within(screen.getByRole('main'));

    expect(main.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(main.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(
      0,
    );
  });

  it('keeps navigation outside of the main content', () => {
    render(<Main />);

    expect(screen.getByRole('main')).not.toContainElement(
      screen.getByRole('link', { name: 'Wróć' }),
    );
  });
});
