import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ListMain } from '../presentation/list-main';

describe('Tests library page', () => {
  it('titles the page with one headline', () => {
    render(<ListMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Tests library' }),
    ).toBeInTheDocument();
  });

  it('tells how many questions and minutes each test has', () => {
    render(<ListMain />);

    expect(
      screen.getByRole('link', { name: /Frontend Core/ }),
    ).toHaveTextContent(/45 questions60 min/);
    expect(
      screen.getByRole('link', { name: /React Advanced/ }),
    ).toHaveTextContent(/55 questions75 min/);
  });

  it('offers creating a new test', () => {
    render(<ListMain />);

    expect(linkTargets('New test')).toEqual(['/tests-name/']);
  });

  it('marks tests as the current area in the menu', () => {
    render(<ListMain />);
    const menu = screen.getByRole('navigation', { name: 'Talent Orbit' });

    expect(
      within(menu).getByRole('link', { current: 'page' }),
    ).toHaveTextContent('Tests');
  });
});
