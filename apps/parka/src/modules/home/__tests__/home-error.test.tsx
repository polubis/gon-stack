import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Main } from '../presentation/main';

let shouldThrow = true;

vi.mock('@/shared/ui/ring', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/ui/ring')>();
  return {
    ...actual,
    Ring: (props: Parameters<typeof actual.Ring>[0]) => {
      if (shouldThrow) throw new Error('boom');
      return <actual.Ring {...props} />;
    },
  };
});

describe('home landing failure', () => {
  afterEach(() => {
    shouldThrow = true;
    vi.restoreAllMocks();
  });

  it('shows an error with code, retry and way back when the landing crashes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<Main />);

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Wystąpił błąd ekranu powitalnego');
    expect(alert.textContent).toContain('HOME_RENDER');
    expect(alert.textContent).toContain('boom');
    expect(
      screen.getByRole('link', { name: 'Wróć' }).getAttribute('href'),
    ).toBe('/');
  });

  it('recovers the landing after retry', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Main />);

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    screen.getByRole('heading', { level: 1, name: 'Parka' });
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
