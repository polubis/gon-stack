import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Main } from '../presentation/main';

const brand = vi.hoisted(() => ({ broken: true }));

vi.mock('@/shared/ui/brand-mark', () => ({
  BrandMark: () => {
    if (brand.broken) throw new Error('boom');
    return null;
  },
}));

afterEach(() => {
  brand.broken = true;
  vi.restoreAllMocks();
});

describe('broken sign up screen', () => {
  it('explains the crash with a code, retry and way back', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(<Main />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Wystąpił błąd widoku rejestracji');
    expect(alert).toHaveTextContent('SIGN_UP_RENDER');
    expect(alert).toHaveTextContent('boom');
    expect(screen.getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('brings the form back on retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<Main />);

    brand.broken = false;
    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(screen.getByLabelText('E-mail')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
