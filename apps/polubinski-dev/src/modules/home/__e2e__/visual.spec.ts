import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedAcceptedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';
import {
  freezeTime,
  seedRandomness,
  imagesDecoded,
  stabilizeVisuals,
  viewports,
} from '@/__e2e__/visual';

const { describe } = test;

for (const [name, viewport] of Object.entries(viewports)) {
  describe(`home visuals - ${name}`, () => {
    test.use({ viewport });

    const commands = {
      'i freeze time': ({ page }) => freezeTime(page),
      'i seed randomness': ({ page }) => seedRandomness(page),
      'i have already accepted cookies': ({ page }) =>
        seedAcceptedConsent(page),
      'im on the home page': ({ page }) => page.goto('/'),
      'the visuals should be stable': ({ page }) => stabilizeVisuals(page),
      'all images should be loaded': ({ page }) => imagesDecoded(page),
      'the cookie banner should be visible': ({ getByE2e }) =>
        expect(getByE2e('cookies:banner')).toBeVisible({ timeout: 8000 }),
      'the cookie reopen trigger should be visible': ({ getByE2e }) =>
        expect(getByE2e('cookies:reopen')).toBeVisible({ timeout: 8000 }),
      'i click customize': ({ getByE2e }) =>
        getByE2e('cookies:customize').click(),
      'the cookie preferences view should be visible': ({ getByE2e }) =>
        expect(getByE2e('cookies:preferences')).toBeVisible(),
      'i open the first faq answer': async ({ getByE2e }) => {
        const trigger = getByE2e('home:faq-first-trigger');
        await trigger.scrollIntoViewIfNeeded();
        await trigger.click();
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      },
      'i open the plan select': async ({ getByE2e }) => {
        const trigger = getByE2e('home:plan-select');
        await trigger.scrollIntoViewIfNeeded();
        await trigger.click();
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      },
      'i open the mobile menu': async ({ getByE2e }) => {
        await getByE2e('home:menu-open').click();
        await expect(getByE2e('home:mobile-menu')).toBeVisible();
      },
      'the home page should match its visual baseline': ({ page }) =>
        expect(page).toHaveScreenshot(`home-${name}.png`, {
          fullPage: true,
          timeout: 15000,
        }),
      'the home page with cookie banner should match its visual baseline': ({
        page,
      }) =>
        expect(page).toHaveScreenshot(`home-banner-${name}.png`, {
          timeout: 15000,
        }),
      'the home page with cookie preferences should match its visual baseline':
        ({ page }) =>
          expect(page).toHaveScreenshot(`home-preferences-${name}.png`, {
            timeout: 15000,
          }),
      'the home page with expanded faq should match its visual baseline': ({
        page,
      }) =>
        expect(page).toHaveScreenshot(`home-faq-expanded-${name}.png`, {
          fullPage: true,
          timeout: 15000,
        }),
      'the home page with open plan select should match its visual baseline': ({
        page,
      }) =>
        expect(page).toHaveScreenshot(`home-plan-select-${name}.png`, {
          timeout: 15000,
        }),
      'the home page with open mobile menu should match its visual baseline': ({
        page,
      }) =>
        expect(page).toHaveScreenshot(`home-mobile-menu-${name}.png`, {
          timeout: 15000,
        }),
      'the footer should match its visual baseline': async ({
        page,
        getByE2e,
      }) => {
        const footer = getByE2e('home:footer');
        // Element shots include whatever floats over the footer: the sticky
        // header and the fixed cookie trigger are not part of it.
        await page.addStyleTag({
          content: `header, [data-e2e='cookies:reopen'] { visibility: hidden !important; }`,
        });
        await footer.scrollIntoViewIfNeeded();
        await expect(getByE2e('home:footer-policy-link')).toBeVisible();
        await expect(footer).toHaveScreenshot(`home-footer-${name}.png`, {
          timeout: 15000,
        });
      },
    } satisfies CommandRegistry<Ctx>;

    test('home page with accepted consent matches visual baseline', async ({
      page,
      getByE2e,
    }) => {
      await interpreter(commands, { page, getByE2e })(
        ['i freeze time'],
        ['i seed randomness'],
        ['i have already accepted cookies'],
        ['im on the home page'],
        ['the visuals should be stable'],
        ['the cookie reopen trigger should be visible'],
        ['all images should be loaded'],
        ['the home page should match its visual baseline'],
      );
    });

    test('home page with cookie banner matches visual baseline', async ({
      page,
      getByE2e,
    }) => {
      await interpreter(commands, { page, getByE2e })(
        ['i freeze time'],
        ['i seed randomness'],
        ['im on the home page'],
        ['the visuals should be stable'],
        ['the cookie banner should be visible'],
        ['all images should be loaded'],
        ['the home page with cookie banner should match its visual baseline'],
      );
    });

    test('home page with cookie preferences matches visual baseline', async ({
      page,
      getByE2e,
    }) => {
      await interpreter(commands, { page, getByE2e })(
        ['i freeze time'],
        ['i seed randomness'],
        ['im on the home page'],
        ['the visuals should be stable'],
        ['the cookie banner should be visible'],
        ['i click customize'],
        ['the cookie preferences view should be visible'],
        ['all images should be loaded'],
        [
          'the home page with cookie preferences should match its visual baseline',
        ],
      );
    });

    test('footer with policy link matches visual baseline', async ({
      page,
      getByE2e,
    }) => {
      await interpreter(commands, { page, getByE2e })(
        ['i freeze time'],
        ['i seed randomness'],
        ['i have already accepted cookies'],
        ['im on the home page'],
        ['the visuals should be stable'],
        ['the cookie reopen trigger should be visible'],
        ['all images should be loaded'],
        ['the footer should match its visual baseline'],
      );
    });

    test('home page with expanded faq matches visual baseline', async ({
      page,
      getByE2e,
    }) => {
      await interpreter(commands, { page, getByE2e })(
        ['i freeze time'],
        ['i seed randomness'],
        ['i have already accepted cookies'],
        ['im on the home page'],
        ['the visuals should be stable'],
        ['the cookie reopen trigger should be visible'],
        ['all images should be loaded'],
        ['i open the first faq answer'],
        ['the home page with expanded faq should match its visual baseline'],
      );
    });

    test('home page with open plan select matches visual baseline', async ({
      page,
      getByE2e,
    }) => {
      await interpreter(commands, { page, getByE2e })(
        ['i freeze time'],
        ['i seed randomness'],
        ['i have already accepted cookies'],
        ['im on the home page'],
        ['the visuals should be stable'],
        ['the cookie reopen trigger should be visible'],
        ['all images should be loaded'],
        ['i open the plan select'],
        [
          'the home page with open plan select should match its visual baseline',
        ],
      );
    });

    if (viewport.width < 1024) {
      test('home page with open mobile menu matches visual baseline', async ({
        page,
        getByE2e,
      }) => {
        await interpreter(commands, { page, getByE2e })(
          ['i freeze time'],
          ['i seed randomness'],
          ['i have already accepted cookies'],
          ['im on the home page'],
          ['the visuals should be stable'],
          ['the cookie reopen trigger should be visible'],
          ['all images should be loaded'],
          ['i open the mobile menu'],
          [
            'the home page with open mobile menu should match its visual baseline',
          ],
        );
      });
    }
  });
}
