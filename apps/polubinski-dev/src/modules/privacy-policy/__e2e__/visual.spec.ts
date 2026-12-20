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
  describe(`privacy policy visuals - ${name}`, () => {
    test.use({ viewport });

    const commands = {
      'i freeze time': ({ page }) => freezeTime(page),
      'i seed randomness': ({ page }) => seedRandomness(page),
      'i have already accepted cookies': ({ page }) =>
        seedAcceptedConsent(page),
      'im on the privacy policy page': ({ page }) =>
        page.goto('/polityka-prywatnosci/'),
      'the visuals should be stable': ({ page }) => stabilizeVisuals(page),
      'the cookie dialog should not appear': ({ page }) =>
        expect(page.getByRole('dialog')).toHaveCount(0),
      'the cookie reopen trigger should appear': ({ getByE2e }) =>
        expect(getByE2e('cookies:reopen')).toBeVisible({ timeout: 8000 }),
      'i click the reopen trigger': ({ getByE2e }) =>
        getByE2e('cookies:reopen').click(),
      'the cookie preferences view should be visible': ({ getByE2e }) =>
        expect(getByE2e('cookies:preferences')).toBeVisible(),
      'all images should be loaded': ({ page }) => imagesDecoded(page),
      'the privacy policy page should match its visual baseline': ({ page }) =>
        expect(page).toHaveScreenshot(`privacy-policy-${name}.png`, {
          fullPage: true,
          timeout: 15000,
        }),
      'the privacy policy with cookie preferences should match its visual baseline':
        ({ page }) =>
          expect(page).toHaveScreenshot(
            `privacy-policy-preferences-${name}.png`,
            {
              timeout: 15000,
            },
          ),
    } satisfies CommandRegistry<Ctx>;

    test('privacy policy page matches visual baseline', async ({
      page,
      getByE2e,
    }) => {
      await interpreter(commands, { page, getByE2e })(
        ['i freeze time'],
        ['i seed randomness'],
        ['i have already accepted cookies'],
        ['im on the privacy policy page'],
        ['the visuals should be stable'],
        ['the cookie dialog should not appear'],
        ['the cookie reopen trigger should appear'],
        ['all images should be loaded'],
        ['the privacy policy page should match its visual baseline'],
      );
    });

    test('privacy policy with reopened cookie preferences matches visual baseline', async ({
      page,
      getByE2e,
    }) => {
      await interpreter(commands, { page, getByE2e })(
        ['i freeze time'],
        ['i seed randomness'],
        ['i have already accepted cookies'],
        ['im on the privacy policy page'],
        ['the visuals should be stable'],
        ['the cookie reopen trigger should appear'],
        ['i click the reopen trigger'],
        ['the cookie preferences view should be visible'],
        ['all images should be loaded'],
        [
          'the privacy policy with cookie preferences should match its visual baseline',
        ],
      );
    });
  });
}
