import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Content } from '../presentation/content';

describe('Privacy policy', () => {
  it('names the controller and the GreenOn Software brand', () => {
    render(<Content />);

    expect(
      screen.getByText(
        /GreenOn Software Adrian Połubiński, Pileckiego 6\/19, 10-693 Olsztyn, NIP: 7431899894/,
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

      // Deep links resolve by id: no accessible query can prove that.
      const section = document.getElementById(anchor)!;

      expect(
        within(section).getByRole('heading', { level: 2 }),
      ).toBeInTheDocument();
    },
  );

  it('offers e-mail as the primary contact channel', () => {
    render(<Content />);

    const link = screen.getByRole('link', {
      name: 'contact@greenonsoftware.com',
    });

    expect(link).toHaveAttribute('href', 'mailto:contact@greenonsoftware.com');
    expect(link).not.toHaveAttribute('target');
  });

  it('states e-mails are kept 14 days and then deleted automatically', () => {
    render(<Content />);

    expect(
      screen.getByText(/przechowywana zawsze przez 14 dni/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/wszystkie e-maile są usuwane automatycznie/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/okres 14 dni dotyczy wyłącznie/),
    ).toBeInTheDocument();
  });

  it('speaks of the Administrator instead of "we"', () => {
    render(<Content />);

    expect(document.body.textContent).not.toMatch(/\b(nas|nam|nasz\w*)\b/i);
  });

  it('offers LinkedIn as the alternative contact channel', () => {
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

  it('names the authority a complaint goes to', () => {
    render(<Content />);

    expect(screen.getByText(/Prezesa Urzędu Ochrony/)).toBeInTheDocument();
  });

  it('tells where the consent choice is kept and for how long', () => {
    render(<Content />);

    expect(
      screen.getAllByText(/polubinski-dev:cookie-consent/)[0],
    ).toBeInTheDocument();
    expect(screen.getAllByText(/12 miesięcy/)[0]).toBeInTheDocument();
  });
});
