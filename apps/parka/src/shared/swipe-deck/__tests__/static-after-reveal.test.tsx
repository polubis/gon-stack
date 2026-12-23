import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SwipeDeck } from '../presentation/swipe-deck';
import { useStaticAfterReveal } from '../presentation/use-static-after-reveal';

const Screen = ({ ready }: { ready: boolean }) => {
  const props = useStaticAfterReveal(ready);
  return (
    <main {...props} aria-label="Ekran">
      <p className="animate-item-in">Wiersz</p>
    </main>
  );
};

describe('static after reveal', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('keeps entrance animations while the screen has no data', () => {
    render(<Screen ready={false} />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByRole('main')).not.toHaveAttribute('data-static');
  });

  it('keeps entrance animations during the first reveal', () => {
    render(<Screen ready />);
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByRole('main')).not.toHaveAttribute('data-static');
  });

  it('turns entrance animations off once the first reveal is over', () => {
    render(<Screen ready />);
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByRole('main')).toHaveAttribute('data-static');
  });

  it('stays static when data reloads later', () => {
    const { rerender } = render(<Screen ready />);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    rerender(<Screen ready={false} />);
    rerender(<Screen ready />);

    expect(screen.getByRole('main')).toHaveAttribute('data-static');
  });

  it('renders swipe neighbours without entrance animations', () => {
    render(
      <SwipeDeck
        lean={1}
        trackRef={{ current: null }}
        previous={null}
        next={<p>Następny</p>}
      >
        <p>Bieżący</p>
      </SwipeDeck>,
    );

    expect(screen.getByText('Bieżący')).toBeVisible();
    expect(
      screen.getByText('Następny').closest('[data-static]'),
    ).not.toBeNull();
    expect(screen.getByText('Bieżący').closest('[data-static]')).toBeNull();
  });
});
