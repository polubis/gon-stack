import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ListMain } from '../presentation/list-main';

describe('Organizations list page', () => {
  it('titles the page with one headline', () => {
    render(<ListMain />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Organizations' }),
    ).toBeInTheDocument();
  });

  it('lists every organization with members count', () => {
    render(<ListMain />);

    expect(screen.getByText('Orbit Labs')).toBeInTheDocument();
    expect(screen.getByText('8 members')).toBeInTheDocument();
    expect(screen.getByText('Northstar Team')).toBeInTheDocument();
    expect(screen.getByText('Product Guild')).toBeInTheDocument();
    expect(screen.getByText('12 members')).toBeInTheDocument();
  });

  it('opens an organization on its own page', () => {
    render(<ListMain />);

    expect(screen.getByRole('link', { name: /Product Guild/ })).toHaveAttribute(
      'href',
      '/organization/product-guild/',
    );
  });

  it('offers creating a new organization', () => {
    render(<ListMain />);

    expect(
      screen.getAllByRole('link', { name: /New organization/ })[0],
    ).toHaveAttribute('href', '/organization-create/');
  });
});
