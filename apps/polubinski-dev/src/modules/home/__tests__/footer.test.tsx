import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { appConfig } from '../configuration/constraints';
import { Footer } from '../presentation/footer';

const navigation = () =>
  within(screen.getByRole('navigation', { name: 'Nawigacja w stopce' }));

describe('Footer', () => {
  it.each([
    ['Konsultacje', appConfig.contactSection.id],
    ['Materiały', appConfig.materialsSection.id],
    ['Plany', appConfig.plansSection.id],
    ['Specjalizacje', appConfig.specializationsSection.id],
    ['FAQ', appConfig.faqSection.id],
    ['O mnie', appConfig.aboutSection.id],
    ['Opinie', appConfig.opinionsSection.id],
  ])('leads to the %s section', (name, id) => {
    render(<Footer />);

    expect(navigation().getByRole('link', { name })).toHaveAttribute(
      'href',
      `#${id}`,
    );
  });

  it.each([
    ['Kontakt', appConfig.contactSection.linkedInLink],
    [
      'Skontaktuj się ze mną na LinkedIn (otworzy się w nowym oknie)',
      appConfig.contactSection.linkedInLink,
    ],
    ['Mój profil na X (otworzy się w nowym oknie)', 'https://x.com/polubis'],
    [
      'Dołącz do mojego kanału Discord (otworzy się w nowym oknie)',
      'https://discord.com/invite/PxXQayT3x3',
    ],
    [
      'Mój profil na Github (otworzy się w nowym oknie)',
      'https://github.com/polubis',
    ],
    ['Design by Małgorzata Kruszyńska', 'https://www.malgokruszynska.com/'],
    ['Powered by GreenOn Software', 'https://greenonsoftware.com'],
  ])('opens "%s" in a new tab', (name, href) => {
    render(<Footer />);

    const link = screen.getByRole('link', { name });

    expect(link).toHaveAttribute('href', href);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('leads to the privacy policy in the same tab', () => {
    render(<Footer />);

    const link = screen.getByRole('link', { name: 'Polityka prywatności' });

    expect(link).toHaveAttribute('href', '/polityka-prywatnosci/');
    expect(link).not.toHaveAttribute('target');
  });
});
