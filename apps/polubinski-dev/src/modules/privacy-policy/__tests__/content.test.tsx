import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Content } from '../presentation/content';

describe('Privacy policy', () => {
  it('names the controller and the GreenOn Software brand', () => {
    render(<Content />);

    expect(
      screen.getByText(
        /Administratorem danych osobowych jest Adrian Połubiński/,
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/GreenOn Software/).length).toBeGreaterThan(0);
  });

  it('lists data subject rights and UODO complaint', () => {
    render(<Content />);

    expect(screen.getByText(/art\. 15\), sprostowania/)).toBeInTheDocument();
    expect(
      screen.getByText(/ul\. Stawki 2, 00-193 Warszawa/),
    ).toBeInTheDocument();
  });

  it('explains how to withdraw consent', () => {
    render(<Content />);

    expect(
      screen.getByText(/równie łatwo, jak ją wyrazić/),
    ).toBeInTheDocument();
  });

  it('names the hosting processor and the analytics gated by consent', () => {
    render(<Content />);

    expect(
      screen.getByText(/Dostawcą hostingu i sieci CDN jest Cloudflare/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/ładowane wyłącznie po Twojej zgodzie/),
    ).toBeInTheDocument();
  });

  it('walks through numbered sections in order', () => {
    render(<Content />);

    const numbers = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => Number.parseInt(heading.textContent ?? '', 10));

    expect(numbers).toEqual(numbers.map((_, index) => index + 1));
    expect(numbers.length).toBeGreaterThan(0);
  });

  it.each(['cookies', 'konsultacje', 'twoje-prawa', 'kontakt'])(
    'can be linked straight to the %s section',
    (anchor) => {
      render(<Content />);

      const section = document.getElementById(anchor)!;

      expect(
        within(section).getByRole('heading', { level: 2 }),
      ).toBeInTheDocument();
    },
  );

  it('offers LinkedIn as the contact channel', () => {
    render(<Content />);

    const link = screen.getByRole('link', {
      name: 'Adrian Połubiński na LinkedIn',
    });

    expect(link).toHaveAttribute(
      'href',
      expect.stringContaining('linkedin.com/in/'),
    );
  });

  it('opens every external link in a new tab without opener', () => {
    render(<Content />);

    const external = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('http'));

    expect(external.length).toBeGreaterThan(0);
    for (const link of external) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    }
  });

  it('gives every section a heading of its own', () => {
    render(<Content />);

    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent);

    expect(new Set(headings).size).toBe(headings.length);
  });
});
