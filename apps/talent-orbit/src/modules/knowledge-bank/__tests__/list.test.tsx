import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ListMain } from '../presentation/list-main';

describe('Knowledge banks page', () => {
  it('titles the page with one headline', () => {
    render(<ListMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Knowledge Banks' }),
    ).toBeInTheDocument();
  });

  it('opens each bank on its own page', () => {
    render(<ListMain />);

    expect(linkTargets(/Frontend Engineering/)).toEqual([
      '/knowledge-bank/frontend-engineering/',
    ]);
    expect(linkTargets(/Data Platform/)).toEqual([
      '/knowledge-bank/data-platform/',
    ]);
    expect(linkTargets(/Backend Engineering/)).toEqual([
      '/knowledge-bank/backend-engineering/',
    ]);
  });

  it('tells how big and how fresh each bank is', () => {
    render(<ListMain />);

    const bank = screen.getByRole('link', { name: /Data Platform/ });

    expect(bank).toHaveTextContent('36 concepts');
    expect(bank).toHaveTextContent('Updated 5 days ago');
  });

  it('offers creating a new bank', () => {
    render(<ListMain />);

    expect(linkTargets(/New bank/)).toEqual(['/knowledge-bank-create/']);
  });

  it('lets the user type a search phrase', async () => {
    const user = userEvent.setup();
    render(<ListMain />);
    const search = screen.getByRole('searchbox');

    await user.type(search, 'data');

    expect(search).toHaveValue('data');
  });

  it('names the icon-only controls', () => {
    render(<ListMain />);

    for (const name of [
      'Open menu',
      'Notifications',
      'Account',
      'Filter banks',
    ]) {
      expect(screen.getAllByRole('button', { name })[0]).toBeEnabled();
    }
  });

  it('lists the main areas in the side menu', () => {
    render(<ListMain />);

    const menu = screen.getByRole('navigation', { name: 'Talent Orbit' });

    expect(
      within(menu)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Home', 'Assessments', 'Invites', 'Support center']);
  });
});
