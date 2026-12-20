import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Main } from '../presentation/main';

describe('Dashboard page', () => {
  it('greets the candidate by an anonymous id', () => {
    render(<Main />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'ANON-CAND-7421' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Candidate · default')).toBeInTheDocument();
  });

  it('lists the privacy promises', () => {
    render(<Main />);

    const card = screen
      .getByRole('heading', { name: 'Your privacy status' })
      .closest('div')!.parentElement!;

    expect(within(card).getAllByRole('listitem')).toHaveLength(3);
    expect(
      within(card).getByText('Your data is private and secure'),
    ).toBeInTheDocument();
    expect(within(card).getByText('You control your data')).toBeInTheDocument();
  });

  it('shows how far the profile setup is', () => {
    render(<Main />);

    expect(
      screen.getByRole('heading', { name: 'Getting started' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Complete profile/ }),
    ).toHaveTextContent('0/4');
  });

  it('marks the dashboard as the current page in the menu', () => {
    render(<Main />);

    const menu = screen.getByRole('navigation', { name: 'Talent Orbit' });

    expect(
      within(menu).getByRole('link', { name: 'Dashboard' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      within(menu).getByRole('link', { name: 'Invites' }),
    ).not.toHaveAttribute('aria-current');
  });

  it('names the icon-only header controls', () => {
    render(<Main />);

    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'Notifications' })[0],
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Account' })).toBeInTheDocument();
  });

  it('puts the first keyboard stop on a real control', async () => {
    const user = userEvent.setup();
    render(<Main />);

    await user.tab();

    expect(document.activeElement?.tagName).toMatch(/^(A|BUTTON)$/);
  });
});
