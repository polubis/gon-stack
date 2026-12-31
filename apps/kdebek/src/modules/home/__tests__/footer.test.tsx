import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Footer } from '../presentation/footer';
import {
  BOOKING_URL,
  GOOGLE_REVIEWS_URL,
  GREENON_URL,
} from '../presentation/links';

describe('Footer', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows business identification', () => {
    render(<Footer />);

    const notice = screen.getByRole('region', { name: 'Dane przedsiębiorcy' });

    expect(notice).toHaveTextContent('NIP: 7393979495');
    expect(notice).toHaveTextContent('REGON: 524421871');
    expect(notice).toHaveTextContent('ul. Profesorska 9A, 10-080 Olsztyn');
  });

  it('offers a heading for contact section', () => {
    render(<Footer />);

    expect(
      screen.getByRole('heading', { name: 'Kontakt' }),
    ).toBeInTheDocument();
  });

  it('leads back to the home page from the brand', () => {
    render(<Footer />);

    expect(
      screen.getByRole('link', { name: /Kacper Dębek.*masazysta-olsztyn/ }),
    ).toHaveAttribute('href', '/');
  });

  it('lets visitor book a visit in a new tab', () => {
    render(<Footer />);

    const booking = screen.getByRole('link', { name: 'Umów wizytę' });

    expect(booking).toHaveAttribute('href', BOOKING_URL);
    expect(booking).toHaveAttribute('target', '_blank');
  });

  it('lets visitor call', () => {
    render(<Footer />);

    expect(
      screen.getByRole('link', { name: '+48 666 735 220' }),
    ).toHaveAttribute('href', 'tel:+48666735220');
  });

  it('lets visitor write an e-mail', () => {
    render(<Footer />);

    expect(
      screen.getByRole('link', { name: /Odpowiemy najszybciej/ }),
    ).toHaveAttribute('href', 'mailto:biuro.masazdebek@gmail.com');
  });

  it('shows the office on a map in a new tab', () => {
    render(<Footer />);

    const map = screen.getByRole('link', { name: 'Zobacz na mapie' });

    expect(map).toHaveAttribute('href', GOOGLE_REVIEWS_URL);
    expect(map).toHaveAttribute('target', '_blank');
  });

  it.each([
    ['Facebook', 'facebook.com'],
    ['Instagram', 'instagram.com'],
    ['LinkedIn', 'linkedin.com'],
    ['YouTube', 'youtube.com'],
  ])('links to the %s profile', (name, host) => {
    render(<Footer />);

    expect(screen.getByRole('link', { name })).toHaveAttribute(
      'href',
      expect.stringContaining(host),
    );
  });

  it.each([
    ['FAQ – najczęstsze pytania', '#faq'],
    ['Polityka prywatności', '/polityka-prywatnosci/'],
    ['Polityka prywatności i cookies', '/polityka-prywatnosci/'],
  ])('keeps visitor on the site for %s', (name, href) => {
    render(<Footer />);

    const link = screen.getByRole('link', { name });

    expect(link).toHaveAttribute('href', href);
    expect(link).not.toHaveAttribute('target');
  });

  it('credits the studio that powers the site', () => {
    render(<Footer />);

    expect(
      screen.getByRole('link', { name: 'Powered by GreenOn Software' }),
    ).toHaveAttribute('href', GREENON_URL);
  });

  it('has no link to a non-existent terms page', () => {
    render(<Footer />);

    expect(
      screen.queryByRole('link', { name: 'Regulamin' }),
    ).not.toBeInTheDocument();
  });

  it('opens external links safely', () => {
    render(<Footer />);

    const external = within(screen.getByRole('contentinfo'))
      .getAllByRole('link')
      .filter((link) => link.getAttribute('target') === '_blank');

    expect(external.length).toBeGreaterThan(0);
    external.forEach((link) =>
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener')),
    );
  });

  it('shows the current year in the copyright line', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2031-03-01T10:00:00.000Z'));

    render(<Footer />);

    expect(screen.getByText(/© 2031/)).toBeInTheDocument();
  });
});
