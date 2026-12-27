import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { typedFrame, useTypedText } from '../use-typed-text';

const Typed = ({ text }: { text: string }) => (
  <p aria-label="typed">{useTypedText(text)}</p>
);

const motion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches: reduce }));

describe('typed text frame', () => {
  it('starts as the old text and ends as the new one', () => {
    expect(typedFrame('abcd', 'wxyz', 0)).toBe('abcd');
    expect(typedFrame('abcd', 'wxyz', 1)).toBe('wxyz');
  });

  it('starts slow and ends fast', () => {
    const typed = (p: number) =>
      typedFrame('aaaaaaaaaa', 'bbbbbbbbbb', p).replace(/a/g, '').length;

    expect(typed(0.5)).toBeLessThan(3);
    expect(typed(0.9)).toBeGreaterThan(6);
  });
});

describe('typed text', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows the first text at once', () => {
    motion(false);
    render(<Typed text="Alfa" />);

    expect(screen.getByLabelText('typed')).toHaveTextContent('Alfa');
  });

  it('types a new text and lands on it', () => {
    motion(false);
    const { rerender } = render(<Typed text="Alfa" />);
    rerender(<Typed text="Omega" />);
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(screen.getByLabelText('typed')).not.toHaveTextContent('Omega');

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByLabelText('typed')).toHaveTextContent('Omega');
  });

  it('retargets a swap in progress to the latest text', () => {
    motion(false);
    const { rerender } = render(<Typed text="Alfa" />);
    rerender(<Typed text="Omega" />);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    rerender(<Typed text="Sigma" />);
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByLabelText('typed')).toHaveTextContent('Sigma');
  });

  it('swaps at once with reduced motion', () => {
    motion(true);
    const { rerender } = render(<Typed text="Alfa" />);
    rerender(<Typed text="Omega" />);

    expect(screen.getByLabelText('typed')).toHaveTextContent('Omega');
  });
});
