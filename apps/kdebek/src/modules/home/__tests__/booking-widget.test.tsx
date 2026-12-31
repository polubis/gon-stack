import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BookingWidget } from '../presentation/booking-widget';
import { BOOKING_URL } from '../presentation/links';

describe('Booking widget', () => {
  it('lets visitor book online in a new tab', () => {
    render(<BookingWidget />);

    const booking = screen.getByRole('link', { name: 'UMÓW WIZYTĘ ONLINE' });

    expect(booking).toHaveAttribute('href', BOOKING_URL);
    expect(booking).toHaveAttribute('target', '_blank');
    expect(booking).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('reassures visitor that data is safe', () => {
    render(<BookingWidget />);

    expect(
      screen.getByText('Twoje dane są bezpieczne i chronione.'),
    ).toBeInTheDocument();
  });
});
