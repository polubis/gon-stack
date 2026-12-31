import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Hero } from '../presentation/hero';
import { BOOKING_URL } from '../presentation/links';

const image = { src: '/hero.webp', width: 1280, height: 720 };

describe('Hero', () => {
  it('announces what the business does in the page heading', () => {
    render(<Hero image={image} />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Masażysta Olsztyn.*Wróć do ruchu.*bez bólu/,
      }),
    ).toBeInTheDocument();
  });

  it('lets visitor book online from every call to action', () => {
    render(<Hero image={image} />);

    const bookings = screen.getAllByRole('link', {
      name: /umów wizytę online/i,
    });

    expect(bookings.length).toBeGreaterThan(1);
    bookings.forEach((link) => {
      expect(link).toHaveAttribute('href', BOOKING_URL);
      expect(link).toHaveAttribute('target', '_blank');
    });
  });

  it('leads to the about section for visitors not ready to book', () => {
    render(<Hero image={image} />);

    expect(
      screen.getByRole('link', { name: 'Poznaj moje podejście' }),
    ).toHaveAttribute('href', '#o-mnie');
  });

  it('lists the areas of help with a short explanation', () => {
    render(<Hero image={image} />);

    const services = within(screen.getByRole('list')).getAllByRole('listitem');

    expect(services).toHaveLength(8);
    expect(services[0]).toHaveTextContent(/Masaż leczniczy.*wywiad, testy/);
    expect(services[7]).toHaveTextContent(/Kark i barki.*pracy siedzącej/);
  });

  it('shows the portrait described for screen readers', () => {
    render(<Hero image={image} />);

    expect(
      screen.getByRole('img', { name: 'Kacper Dębek — masażysta' }),
    ).toHaveAttribute('src', '/hero.webp');
  });

  it('offers the portrait in sizes matching the screen', () => {
    render(
      <Hero
        image={{ ...image, srcSet: '/hero-640.webp 640w', sizes: '100vw' }}
      />,
    );

    const portrait = screen.getByRole('img', {
      name: 'Kacper Dębek — masażysta',
    });

    expect(portrait).toHaveAttribute('srcset', '/hero-640.webp 640w');
    expect(portrait).toHaveAttribute('sizes', '100vw');
  });

  it('builds trust with ratings and experience', () => {
    render(<Hero image={image} />);

    expect(
      screen.getByText(/5\.0 Google.*5\.0 Booksy.*5 lat praktyki/),
    ).toBeInTheDocument();
  });
});
