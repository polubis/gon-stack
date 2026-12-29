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

  it('moves keyboard user into the menu and through its links', async () => {
    const user = userEvent.setup();
    render(<LayoutNavigation />);

    screen.getByRole('button', { name: 'Otwórz menu' }).focus();
    await user.keyboard('{Enter}');
    const menu = within(mobileMenu()!);

    expect(menu.getByRole('button', { name: 'Zamknij menu' })).toHaveFocus();
    await user.tab();
    expect(menu.getByRole('link', { name: 'FAQ' })).toHaveFocus();
    await user.tab();
    expect(menu.getByRole('link', { name: 'Kontakt' })).toHaveFocus();
  });

  it.each([0, 2])(
    'closes mobile menu on Escape after %i tabs and returns to the toggle',
    async (tabs) => {
      const { user } = await openMenu();

      for (let i = 0; i < tabs; i++) await user.tab();
      await user.keyboard('{Escape}');

      expect(mobileMenu()).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Otwórz menu' })).toHaveFocus();
    },
  );

  it.each(['Kontakt', 'Zamknij menu'])(
    'returns to the toggle after using %s',
    async (name) => {
      const { user, menu } = await openMenu();

      await user.click(
        menu.queryByRole('link', { name }) ??
          menu.getByRole('button', { name }),
      );

      expect(screen.getByRole('button', { name: 'Otwórz menu' })).toHaveFocus();
    },
  );

  it.each(['Plany', 'Umów konsultację'])(
    'leaves focus to the target section after picking %s',
    async (name) => {
      const { user, menu } = await openMenu();

      await user.click(menu.getByRole('link', { name }));

      expect(
        screen.getByRole('button', { name: 'Otwórz menu' }),
      ).not.toHaveFocus();
    },
  );

  it('leaves desktop navigation focus alone on Escape', async () => {
    const user = userEvent.setup();
    render(<LayoutNavigation />);
    const link = screen.getByRole('link', { name: 'FAQ' });

    link.focus();
    await user.keyboard('{Escape}');

    expect(link).toHaveFocus();
  });

  it('stays open when an overlay above claims Escape', async () => {
    const { user } = await openMenu();
    const claim = (event: KeyboardEvent) => event.preventDefault();
    window.addEventListener('keydown', claim, { capture: true });

    await user.keyboard('{Escape}');
    window.removeEventListener('keydown', claim, { capture: true });

    expect(mobileMenu()).toBeInTheDocument();
  });
});
