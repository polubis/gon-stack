import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { appConfig } from '../configuration/constraints';
import { LayoutNavigation } from '../presentation/layout-navigation';

const sectionLinks = [
  ['FAQ', `#${appConfig.faqSection.id}`],
  ['Materiały', `#${appConfig.materialsSection.id}`],
  ['O mnie', `#${appConfig.aboutSection.id}`],
  ['Opinie', `#${appConfig.opinionsSection.id}`],
  ['Plany', `#${appConfig.plansSection.id}`],
  ['Specjalizacje', `#${appConfig.specializationsSection.id}`],
  ['Umów konsultację', `#${appConfig.contactSection.id}`],
] as const;

const mobileMenu = () =>
  screen.queryByRole('navigation', { name: 'Nawigacja mobilna' });

const openMenu = async () => {
  const user = userEvent.setup();
  render(<LayoutNavigation />);
  await user.click(screen.getByRole('button', { name: 'Otwórz menu' }));

  return { user, menu: within(mobileMenu()!) };
};

describe('Main navigation', () => {
  it.each(sectionLinks)('leads to the %s section', (name, href) => {
    render(<LayoutNavigation />);

    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
  });

  it('opens contact profile in a new tab', () => {
    render(<LayoutNavigation />);

    const link = screen.getByRole('link', { name: 'Kontakt' });

    expect(link).toHaveAttribute('href', appConfig.contactSection.linkedInLink);
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('leads home from the logo', () => {
    render(<LayoutNavigation />);

    expect(screen.getByRole('link', { name: 'Logo' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('keeps mobile menu closed at start', () => {
    render(<LayoutNavigation />);

    expect(mobileMenu()).not.toBeInTheDocument();
  });

  it('offers the same destinations in the mobile menu', async () => {
    const { menu } = await openMenu();

    for (const [name, href] of sectionLinks) {
      expect(menu.getByRole('link', { name })).toHaveAttribute('href', href);
    }
    expect(menu.getByRole('link', { name: 'Kontakt' })).toHaveAttribute(
      'target',
      '_blank',
    );
  });

  it('closes mobile menu with its close button', async () => {
    const { user, menu } = await openMenu();

    await user.click(menu.getByRole('button', { name: 'Zamknij menu' }));

    expect(mobileMenu()).not.toBeInTheDocument();
  });

  it.each(['Plany', 'Kontakt', 'Umów konsultację'])(
    'closes mobile menu after picking %s',
    async (name) => {
      const { user, menu } = await openMenu();

      await user.click(menu.getByRole('link', { name }));

      expect(mobileMenu()).not.toBeInTheDocument();
    },
  );

  it('opens and closes mobile menu with the keyboard', async () => {
    const user = userEvent.setup();
    render(<LayoutNavigation />);

    screen.getByRole('button', { name: 'Otwórz menu' }).focus();
    await user.keyboard('{Enter}');
    screen.getByRole('button', { name: 'Zamknij menu' }).focus();
    await user.keyboard(' ');

    expect(mobileMenu()).not.toBeInTheDocument();
  });
});
