import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Content } from '../presentation/content';

describe('Privacy policy', () => {
  it('names controller with NIP and e-mail', () => {
    render(<Content />);

    expect(screen.getByText(/NIP: 7393979495/)).toBeInTheDocument();
    expect(
      screen.getAllByText(/biuro\.masazdebek@gmail\.com/).length,
    ).toBeGreaterThan(0);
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

  it('names the processors and how long data is kept', () => {
    render(<Content />);

    expect(
      screen.getByText(/Dostawcą hostingu i sieci CDN jest Cloudflare/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Logi serwera przechowywane są przez 7 dni/),
    ).toBeInTheDocument();
  });

  it('walks through numbered sections in order', () => {
    render(<Content />);

    const numbers = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => Number.parseInt(heading.textContent ?? '', 10));

    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it.each(['cookies', 'rezerwacja-wizyt', 'twoje-prawa', 'kontakt'])(
    'can be linked straight to the %s section',
    (anchor) => {
      render(<Content />);

      const section = document.getElementById(anchor)!;

      expect(
        within(section).getByRole('heading', { level: 2 }),
      ).toBeInTheDocument();
    },
  );

  it('links to the Google privacy policy in a new tab safely', () => {
    render(<Content />);

    const link = screen.getByRole('link', {
      name: 'policies.google.com/privacy',
    });

    expect(link).toHaveAttribute('href', 'https://policies.google.com/privacy');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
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
