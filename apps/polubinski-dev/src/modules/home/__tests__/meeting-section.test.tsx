import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubBrowserApis } from '@/__tests__/browser-stubs';
import { renderInHome } from '@/__tests__/render-home';

import { appConfig } from '../configuration/constraints';
import type { Testimonial } from '../domain/models';
import { testimonialFixtures } from '../integration/fixtures';
import { MeetingSection } from '../presentation/meeting-section';

const { calendarLink, linkedInLink } = appConfig.contactSection;

const renderSection = (testimonials: Testimonial[] = testimonialFixtures) =>
  renderInHome(<MeetingSection />, { testimonials });

const rotate = (times = 1) =>
  act(() => {
    vi.advanceTimersByTime(5000 * times);
  });

const expectOnlyOpinionOf = ({ name }: Testimonial) => {
  const [opinion, ...others] = screen.getAllByRole('figure');

  expect(others).toHaveLength(0);
  expect(opinion).toHaveTextContent(name);
};

const bookingLink = () => screen.getByRole('link');

const calendarContext = '(kalendarz Google, otwiera się w nowej karcie)';
const linkedInContext = '(LinkedIn, otwiera się w nowej karcie)';

describe('Meeting section testimonials', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('exposes only the first opinion to the visitor', () => {
    renderSection();

    expectOnlyOpinionOf(testimonialFixtures[0]!);
  });

  it('exposes only the next opinion after the rotation interval', () => {
    renderSection();

    rotate();

    expectOnlyOpinionOf(testimonialFixtures[1]!);
  });

  it('starts over after the last opinion', () => {
    renderSection();

    rotate(testimonialFixtures.length);

    expectOnlyOpinionOf(testimonialFixtures[0]!);
  });

  it('keeps a single opinion in place', () => {
    renderSection(testimonialFixtures.slice(0, 1));

    rotate(3);

    expectOnlyOpinionOf(testimonialFixtures[0]!);
  });

  it('still offers booking without any opinion', () => {
    renderSection([]);

    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
    expect(bookingLink()).toBeInTheDocument();
  });
});

describe('Meeting plan picker', () => {
  beforeEach(stubBrowserApis);
  afterEach(() => vi.unstubAllGlobals());

  const pick = async (plan: string) => {
    const user = userEvent.setup();
    renderSection([]);
    await user.click(screen.getByRole('combobox', { name: 'Pokaż plany' }));
    await user.click(screen.getByRole('option', { name: plan }));
  };

  it('points to LinkedIn until a plan is picked', () => {
    renderSection([]);

    expect(bookingLink()).toHaveAttribute('href', linkedInLink);
    expect(bookingLink()).toHaveAccessibleName(
      `Dowiedz się więcej ${linkedInContext}`,
    );
    expect(bookingLink()).toHaveAttribute('target', '_blank');
  });

  it.each([
    'Spotkanie zapoznawcze',
    'Senior w Rok',
    'Mocked Technical Interview',
    'Konsultacja 1h',
    'CV Mastering',
  ])('books %s in the calendar', async (plan) => {
    await pick(plan);

    expect(bookingLink()).toHaveAttribute('href', calendarLink);
    expect(bookingLink()).toHaveAccessibleName(
      `Umów spotkanie ${calendarContext}`,
    );
  });

  it('tells the visitor the calendar button by its real label', async () => {
    await pick('Senior w Rok');

    expect(bookingLink()).toHaveAccessibleName(
      `Umów spotkanie ${calendarContext}`,
    );
    expect(
      screen.getByText('Umów spotkanie', { selector: 'strong' }),
    ).toBeInTheDocument();
  });

  it('tells the visitor that only calendar plans open the calendar', () => {
    renderSection([]);

    expect(
      screen.getByText(/Dla pozostałych opcji przycisk prowadzi na LinkedIn/),
    ).toBeInTheDocument();
  });

  it('arranges a custom plan over LinkedIn', async () => {
    await pick('Własny Plan');

    expect(bookingLink()).toHaveAttribute('href', linkedInLink);
    expect(bookingLink()).toHaveAccessibleName(
      `Dogadajmy się ${linkedInContext}`,
    );
  });

  it('picks a plan with the keyboard', async () => {
    const user = userEvent.setup();
    renderSection([]);

    screen.getByRole('combobox', { name: 'Pokaż plany' }).focus();
    await user.keyboard('{Enter}');
    await user.keyboard('{ArrowDown}{Enter}');

    expect(
      screen.getByRole('combobox', { name: 'Pokaż plany' }),
    ).toHaveTextContent('Spotkanie zapoznawcze');
    expect(bookingLink()).toHaveAttribute('href', calendarLink);
  });
});
