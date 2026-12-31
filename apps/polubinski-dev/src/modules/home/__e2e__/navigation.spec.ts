import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';
import { viewports } from '@/__e2e__/visual';

const { describe } = test;

type SectionId = 'faq' | 'plans' | 'materials';

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  // Clicks before hydration are lost.
  'im on the home page': async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  },
  'i open the mobile menu': ({ getByE2e }) =>
    getByE2e('home:menu-open').click(),
  'i close the mobile menu': ({ getByE2e }) =>
    getByE2e('home:mobile-menu')
      .getByRole('button', { name: 'Zamknij menu' })
      .click(),
  'i open the mobile menu with the keyboard': async ({ page, getByE2e }) => {
    await getByE2e('home:menu-open').focus();
    await page.keyboard.press('Enter');
  },
  'i press': ({ page }, key: 'Tab' | 'Escape') => page.keyboard.press(key),
  'focus should never go behind the menu while pressing': async (
    { page },
    key: 'Tab' | 'Shift+Tab',
  ) => {
    // Longer than one full round, so it wraps past both ends of the menu.
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press(key);
      expect(
        await page.evaluate(() => {
          const { activeElement, body } = document;
          const allowed =
            '[data-e2e="home:mobile-menu"], #cookies-root, #cookies-reopen';

          return activeElement === body || activeElement?.closest(allowed)
            ? null
            : activeElement?.outerHTML;
        }),
      ).toBeNull();
    }
  },
  'i open cookie settings': ({ getByE2e }) =>
    getByE2e('cookies:reopen').click(),
  'i leave cookie settings': ({ getByE2e }) => getByE2e('cookies:back').click(),
  'cookie settings should be closed': ({ getByE2e }) =>
    expect(getByE2e('cookies:preferences')).toBeHidden(),
  'i widen the window to laptop': ({ page }) =>
    page.setViewportSize(viewports.laptop),
  'the focused control should be': ({ getByE2e }, name: string) =>
    expect(getByE2e('home:mobile-menu').locator(':focus')).toHaveAccessibleName(
      name,
    ),
  'the menu button should be focused': ({ getByE2e }) =>
    expect(getByE2e('home:menu-open')).toBeFocused(),
  'i pick in the mobile menu': ({ getByE2e }, name: string) =>
    getByE2e('home:mobile-menu').getByRole('link', { name }).click(),
  'i pick in the header': ({ page }, name: string) =>
    page
      .getByRole('banner', { name: 'Główna nawigacja' })
      .getByRole('link', { name })
      .click(),
  'i follow the senior program banner': ({ page }) =>
    page.getByRole('link', { name: 'Sprawdź program senior w rok' }).click(),
  'i pick a plan with the keyboard': async ({ page, getByE2e }) => {
    await getByE2e('home:plan-select').focus();
    await page.keyboard.press('Enter');
    // Options take focus a tick later: wait for it, or the key is lost.
    await expect(
      page.getByRole('option', { name: 'Wybierz plan' }),
    ).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(
      page.getByRole('option', { name: 'Spotkanie zapoznawcze' }),
    ).toBeFocused();
    await page.keyboard.press('Enter');
  },
  'the chosen plan should be': ({ getByE2e }, plan: string) =>
    expect(getByE2e('home:plan-select')).toHaveText(plan),
  'nothing should be animating in the meeting section': async ({ page }) => {
    const section = page.getByRole('region', {
      name: 'Umów spotkanie',
      exact: true,
    });
    await expect(section).toBeVisible();
    expect(
      await section.evaluate(
        (node) => node.getAnimations({ subtree: true }).length,
      ),
    ).toBe(0);
  },
  'a link should be named': ({ page }, name: string) =>
    expect(page.getByRole('link', { name, exact: true })).toHaveCount(1),
  'booking should lead to the calendar': ({ page }) =>
    expect(
      page.getByRole('link', {
        name: 'Umów spotkanie (kalendarz Google, otwiera się w nowej karcie)',
      }),
    ).toHaveAttribute('href', /calendar\.app\.google/),
  'the mobile menu should be open': ({ getByE2e }) =>
    expect(getByE2e('home:mobile-menu')).toBeVisible(),
  'the mobile menu should be closed': ({ getByE2e }) =>
    expect(getByE2e('home:mobile-menu')).toHaveCount(0),
  'the menu button should be hidden': ({ getByE2e }) =>
    expect(getByE2e('home:menu-open')).toBeHidden(),
  'i should be at the section': async ({ page }, id: SectionId) => {
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(
      page.locator(`#${id}`).getByRole('heading', { level: 2 }).first(),
    ).toBeInViewport();
  },
} satisfies CommandRegistry<Ctx>;

describe('home navigation - mobile', () => {
  test.use({ viewport: viewports.mobile });

  test('visitor closes the menu and stays on the page', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i open the mobile menu'],
      ['the mobile menu should be open'],
      ['i close the mobile menu'],
      ['the mobile menu should be closed'],
      ['the menu button should be focused'],
    );
  });

  test('visitor cannot tab behind the open menu', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i open the mobile menu with the keyboard'],
      ['focus should never go behind the menu while pressing', 'Tab'],
      ['focus should never go behind the menu while pressing', 'Shift+Tab'],
    );
  });

  test('visitor reaches cookie settings over the open menu', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i open the mobile menu'],
      ['i open cookie settings'],
      ['i leave cookie settings'],
      ['cookie settings should be closed'],
      ['the mobile menu should be open'],
      ['focus should never go behind the menu while pressing', 'Tab'],
    );
  });

  test('visitor widens the window with the menu open', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i open the mobile menu'],
      ['i widen the window to laptop'],
      ['the mobile menu should be closed'],
      ['i pick in the header', 'FAQ'],
      ['i should be at the section', 'faq'],
    );
  });

  test('visitor uses the menu with the keyboard only', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i open the mobile menu with the keyboard'],
      ['the focused control should be', 'Zamknij menu'],
      ['i press', 'Tab'],
      ['the focused control should be', 'FAQ'],
      ['i press', 'Escape'],
      ['the mobile menu should be closed'],
      ['the menu button should be focused'],
    );
  });

  test('visitor jumps to plans from the menu', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i open the mobile menu'],
      ['i pick in the mobile menu', 'Plany'],
      ['the mobile menu should be closed'],
      ['i should be at the section', 'plans'],
    );
  });
});

describe('home navigation - laptop', () => {
  test.use({ viewport: viewports.laptop });

  test('visitor jumps to sections from the header', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['the menu button should be hidden'],
      ['i pick in the header', 'FAQ'],
      ['i should be at the section', 'faq'],
      ['i pick in the header', 'Materiały'],
      ['i should be at the section', 'materials'],
    );
  });

  test('visitor reaches plans from the top banner', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i follow the senior program banner'],
      ['i should be at the section', 'plans'],
    );
  });

  test('visitor hears links named by their visible text', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['a link should be named', 'Sprawdź program senior w rok'],
      ['a link should be named', 'Wybierz plan rozwoju'],
      [
        'a link should be named',
        'Poznajmy się! Umów pierwsze spotkanie zapoznawcze (otwiera się w nowej karcie)',
      ],
      [
        'a link should be named',
        'Sprawdź moją wiedzę Pełna lista technologii i obszarów wsparcia (otwiera się w nowej karcie)',
      ],
      [
        'a link should be named',
        'Dowiedz się więcej (LinkedIn, otwiera się w nowej karcie)',
      ],
    );
  });

  test('visitor asking for reduced motion sees a still testimonial', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['nothing should be animating in the meeting section'],
    );
  });

  test('visitor books a picked plan using only the keyboard', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i pick a plan with the keyboard'],
      ['the chosen plan should be', 'Spotkanie zapoznawcze'],
      ['booking should lead to the calendar'],
    );
  });
});
