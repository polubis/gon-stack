import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { appConfig } from '../configuration/constraints';
import { PlansSection } from '../presentation/plans-section';

const plans = [
  ['Spotkanie zapoznawcze', 'Bezpłatne', 'Umów spotkanie'],
  ['Konsultacja 1h', '123 PLN', 'Umów spotkanie'],
  ['Mocked Technical Interview', '369 PLN', 'Umów spotkanie'],
  ['Senior w Rok', '4920 PLN', 'Umów spotkanie'],
  ['Własny Plan', 'Do ustalenia', 'Dogadajmy się'],
  ['CV Mastering', '246 PLN', 'Umów spotkanie'],
] as const;

const card = (name: string) => within(screen.getByRole('article', { name }));

describe('Learning plans', () => {
  it('offers every plan once', () => {
    render(<PlansSection />);

    expect(screen.getAllByRole('article')).toHaveLength(plans.length);
  });

  it.each(plans)('shows price of %s', (name, price) => {
    render(<PlansSection />);

    expect(card(name).getByText(price)).toBeInTheDocument();
  });

  it.each(plans)('books %s in the calendar', (name, _, action) => {
    render(<PlansSection />);

    const link = card(name).getByRole('link', { name: action });

    expect(link).toHaveAttribute('href', appConfig.contactSection.calendarLink);
    expect(link).toHaveAttribute('target', '_blank');
  });

  it.each(plans)('explains how %s works in a new tab', (name) => {
    render(<PlansSection />);

    const link = card(name).getByRole('link', { name: 'Jak to działa?' });

    expect(link).toHaveAttribute(
      'href',
      expect.stringContaining('4markdown.com/document-preview'),
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('lists benefits under a name of the plan', () => {
    render(<PlansSection />);

    const benefits = card('Konsultacja 1h').getByRole('list', {
      name: 'Co otrzymujesz w ramach Konsultacja 1h',
    });

    expect(within(benefits).getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('describes each card with its short pitch', () => {
    render(<PlansSection />);

    expect(
      screen.getByRole('article', { name: 'Spotkanie zapoznawcze' }),
    ).toHaveAccessibleDescription(
      'Pierwszy krok do świadomej współpracy bez zobowiązań',
    );
  });
});
