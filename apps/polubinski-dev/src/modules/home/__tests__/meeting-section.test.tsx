import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { testimonialFixtures } from '../integration/fixtures';
import { Provider } from '../presentation/context';
import { MeetingSection } from '../presentation/meeting-section';

const renderSection = () =>
  render(
    <Provider
      value={{
        testimonials: testimonialFixtures,
        articles: [],
        scoreStats: null,
      }}
    >
      <MeetingSection />
    </Provider>,
  );

describe('Meeting section testimonials', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('exposes only the first opinion to the visitor', () => {
    renderSection();

    const [opinion, ...others] = screen.getAllByRole('figure');

    expect(others).toHaveLength(0);
    expect(opinion).toHaveTextContent(testimonialFixtures[0]!.name);
  });

  it('exposes only the next opinion after the rotation interval', () => {
    renderSection();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    const [opinion, ...others] = screen.getAllByRole('figure');

    expect(others).toHaveLength(0);
    expect(opinion).toHaveTextContent(testimonialFixtures[1]!.name);
  });
});
