import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedAcceptedConsent } from '@/__e2e__/cookie-consent';
import { imagesDecoded } from '@/__e2e__/images';
import { test, type Ctx } from '@/__e2e__/test';
import { viewports } from '@/__e2e__/viewports';

const { describe } = test;

for (const [name, viewport] of Object.entries(viewports)) {
  describe(name, () => {
    test.use({ viewport });

    const commands = {
      // pauseAt (not install alone) actually freezes time, so the
      // about-gallery carousel's autoplay setInterval never fires
      'i freeze time': ({ page }) => page.clock.pauseAt(new Date()),
      'i have already accepted cookies': ({ page }) =>
        seedAcceptedConsent(page),
      'im on the home page': ({ page }) => page.goto('/'),
      'all images should be loaded': ({ page }) => imagesDecoded(page),
      'i should match the home page screenshot': ({ page }) =>
        expect(page).toHaveScreenshot(`home-${name}.png`, {
          fullPage: true,
          timeout: 15000,
        }),
    } satisfies CommandRegistry<Ctx>;

    test('home page matches visual baseline', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i freeze time'],
        ['i have already accepted cookies'],
        ['im on the home page'],
        ['all images should be loaded'],
        ['i should match the home page screenshot'],
      );
    });
  });
}
