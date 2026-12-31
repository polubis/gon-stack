import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';
import { phone } from '@/__e2e__/viewports';

const { describe } = test;

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the home page': ({ page }) => page.goto('/'),

  'i choose in the top menu': ({ getByE2e }, name: string) =>
    getByE2e('home:nav-desktop').getByRole('link', { name }).click(),
  'i choose in the mobile menu': ({ getByE2e }, name: string) =>
    getByE2e('home:nav-menu-mobile').getByRole('link', { name }).click(),
  'i choose in the footer': ({ page }, name: string) =>
    page
      .getByRole('contentinfo')
      .getByRole('link', { name, exact: true })
      .click(),
  'i choose the back link': ({ page }) =>
    page.getByRole('link', { name: 'Wróć', exact: true }).click(),
  'i press enter on the menu toggle': ({ getByE2e }) =>
    getByE2e('home:nav-toggle').press('Enter'),
  'i press escape': ({ page }) => page.keyboard.press('Escape'),
  'the menu toggle should have focus': ({ getByE2e }) =>
    expect(getByE2e('home:nav-toggle')).toBeFocused(),

  'the menu should offer online booking': ({ getByE2e }) =>
    expect(
      getByE2e('home:nav-menu-mobile').getByRole('link', {
        name: 'Umów wizytę online',
      }),
    ).toHaveAttribute('target', '_blank'),
  'every link to another site should open a safe new tab': async ({ page }) => {
    const links = await page.locator('a[href^="http"]').all();
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
  },
  'i should see the heading': ({ page }, name: string | RegExp) =>
    expect(page.getByRole('heading', { name })).toBeInViewport(),
  'i should see the price list': ({ page }) =>
    expect(
      page.getByRole('tablist', { name: 'Rodzaj oferty' }),
    ).toBeInViewport(),
  'the menu toggle should offer to open the menu': async ({ getByE2e }) => {
    const toggle = getByE2e('home:nav-toggle');
    await expect(toggle).toHaveAccessibleName('Otwórz menu');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  },
  'the menu toggle should offer to close the menu': async ({ getByE2e }) => {
    const toggle = getByE2e('home:nav-toggle');
    await expect(toggle).toHaveAccessibleName('Zamknij menu');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  },
  'the mobile menu should be hidden': ({ getByE2e }) =>
    expect(getByE2e('home:nav-menu-mobile')).toBeHidden(),
  'the mobile menu should be visible': ({ getByE2e }) =>
    expect(getByE2e('home:nav-menu-mobile')).toBeVisible(),
} satisfies CommandRegistry<Ctx>;

describe('home page navigation', () => {
  test('never loses the visitor when leaving for another site', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['every link to another site should open a safe new tab'],
    );
  });

  describe('on a desktop', () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test('top menu takes visitor to each section', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['i choose in the top menu', 'O mnie'],
        ['i should see the heading', /Nazywam się/],
        ['i choose in the top menu', 'Cennik'],
        ['i should see the price list'],
        ['i choose in the top menu', 'Oferta'],
        ['i should see the heading', /Wybierz masaż dopasowany/],
        ['i choose in the top menu', 'Kontakt'],
        ['i should see the heading', 'Dane przedsiębiorcy'],
      );
    });

    test('footer takes visitor to the frequent questions', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['i choose in the footer', 'FAQ – najczęstsze pytania'],
        ['i should see the heading', 'Najczęściej zadawane pytania'],
      );
    });

    test('visitor reads the privacy policy and comes back', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['i choose in the footer', 'Polityka prywatności'],
        ['i should see the heading', 'Polityka prywatności'],
        ['i choose the back link'],
        ['i should see the heading', /Wróć do ruchu/],
      );
    });
  });

  describe('on a phone', () => {
    test.use({ viewport: phone });

    test('menu opens and closes by keyboard', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['the menu toggle should offer to open the menu'],
        ['the mobile menu should be hidden'],
        ['i press enter on the menu toggle'],
        ['the menu toggle should offer to close the menu'],
        ['the mobile menu should be visible'],
        ['i press enter on the menu toggle'],
        ['the menu toggle should offer to open the menu'],
        ['the mobile menu should be hidden'],
      );
    });

    test('escape closes the menu and returns focus to its toggle', async ({
      e2e,
    }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['i press enter on the menu toggle'],
        ['the mobile menu should be visible'],
        ['i press escape'],
        ['the mobile menu should be hidden'],
        ['the menu toggle should offer to open the menu'],
        ['the menu toggle should have focus'],
      );
    });

    test('menu offers online booking', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['i press enter on the menu toggle'],
        ['the menu should offer online booking'],
      );
    });

    test('menu closes after visitor picks a section', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['i press enter on the menu toggle'],
        ['i choose in the mobile menu', 'Cennik'],
        ['the mobile menu should be hidden'],
        ['the menu toggle should offer to open the menu'],
        ['i should see the price list'],
      );
    });
  });
});
