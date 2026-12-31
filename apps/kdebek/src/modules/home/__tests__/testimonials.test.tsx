import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BOOKING_URL, GOOGLE_REVIEWS_URL } from '../presentation/links';
import { Testimonials } from '../presentation/testimonials';

const image = { src: '/therapy.webp', width: 960, height: 720 };

describe('Testimonials', () => {
  it('quotes patients with their name and complaint', () => {
    render(<Testimonials image={image} />);

    const opinions = screen.getAllByRole('article');

    expect(opinions).toHaveLength(6);
    expect(within(opinions[0]!).getByText('Marek W.')).toBeInTheDocument();
    expect(
      within(opinions[0]!).getByText('Ból kręgosłupa'),
    ).toBeInTheDocument();
  });

  it('shows every opinion with the words of the patient', () => {
    render(<Testimonials image={image} />);

    screen
      .getAllByRole('article')
      .forEach((opinion) => expect(opinion).toHaveTextContent(/.{80,}/));
  });

  it.each([
    ['52 opinii', GOOGLE_REVIEWS_URL],
    ['66 opinii', BOOKING_URL],
  ])('lets visitor verify %s at the source', (name, url) => {
    render(<Testimonials image={image} />);

    const source = screen.getByRole('link', { name });

    expect(source).toHaveAttribute('href', url);
    expect(source).toHaveAttribute('target', '_blank');
    expect(source).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('exposes only the meaningful picture to screen readers', () => {
    render(<Testimonials image={image} />);

    expect(screen.getByRole('img')).toHaveAccessibleName('Gabinet masażu');
  });
});
