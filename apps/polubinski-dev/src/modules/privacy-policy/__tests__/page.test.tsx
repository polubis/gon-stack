import { render, screen } from '@testing-library/react';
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

  it('keeps navigation outside of the main content', () => {
    render(<Main />);

    expect(screen.getByRole('main')).not.toContainElement(
      screen.getByRole('link', { name: 'Wróć' }),
    );
  });
});
