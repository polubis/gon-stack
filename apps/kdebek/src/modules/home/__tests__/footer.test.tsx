import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Footer } from '../presentation/footer';
import {
  BOOKING_URL,
  FACEBOOK_URL,
  INSTAGRAM_URL,
  LINKEDIN_URL,
  MAILTO_URL,
  PHONE_URL,
  YOUTUBE_URL,
} from '../presentation/links';

describe('Footer', () => {
  it('shows business identification', () => {
    render(<Footer />);

    const notice = screen.getByRole('region', { name: 'Dane przedsiębiorcy' });

    expect(notice).toHaveTextContent('NIP: 7393979495');
    expect(notice).toHaveTextContent('ul. Profesorska 9A');
  });

  it('links to privacy policy', () => {
    render(<Footer />);

    expect(
      screen.getByRole('link', { name: 'Polityka prywatności i cookies' }),
    ).toHaveAttribute('href', '/polityka-prywatnosci/');
  });

  it('has no link to a non-existent terms page', () => {
    render(<Footer />);

    expect(screen.queryByRole('link', { name: 'Regulamin' })).toBeNull();
  });

  it('offers a heading for contact section', () => {
    render(<Footer />);

    expect(
      screen.getByRole('heading', { name: 'Kontakt' }),
    ).toBeInTheDocument();
  });

  it('lets visitor book a visit in a new tab', () => {
    render(<Footer />);

    const booking = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href') === BOOKING_URL);

    expect(booking.length).toBeGreaterThan(0);
    expect(booking[0]).toHaveAttribute('target', '_blank');
    expect(booking[0]).toHaveAttribute(
      'rel',
      expect.stringContaining('noopener'),
    );
  });

  it('lets visitor call and write', () => {
    render(<Footer />);

    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));

    expect(hrefs).toContain(PHONE_URL);
    expect(hrefs).toContain(MAILTO_URL);
  });

  it('links to every social profile with an accessible name', () => {
    render(<Footer />);

    const social = screen
      .getAllByRole('link')
      .filter((link) =>
        [FACEBOOK_URL, INSTAGRAM_URL, LINKEDIN_URL, YOUTUBE_URL].includes(
          link.getAttribute('href') ?? '',
        ),
      );

    expect(social).toHaveLength(4);
    expect(
      social.every((link) => (link.getAttribute('aria-label') ?? '') !== ''),
    ).toBe(true);
  });

  it('opens external links safely', () => {
    render(<Footer />);

    const external = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('target') === '_blank');

    expect(external.length).toBeGreaterThan(0);
    expect(
      external.every((link) => link.getAttribute('rel')?.includes('noopener')),
    ).toBe(true);
  });
});
