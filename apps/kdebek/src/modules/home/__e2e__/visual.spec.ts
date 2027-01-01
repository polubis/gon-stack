import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedAcceptedConsent } from '@/__e2e__/cookie-consent';
import { imagesDecoded } from '@/__e2e__/images';
import { test, type Ctx } from '@/__e2e__/test';
import { viewports } from '@/__e2e__/viewports';
import { copy } from '../presentation/copy';

const { describe } = test;

const BASELINE_YEAR = '2026';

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
      // the static page carries the year of its build, out of the clock's reach
      'the copyright year is the one of the baseline': ({ page }) =>
        page.getByText(copy.footer.copyrightSuffix).evaluate((line, year) => {
          const node = Array.from(line.childNodes).find((child) =>
            /^\d{4}$/.test(child.textContent ?? ''),
          );
          if (!node) throw new Error('copyright year not found');
          node.textContent = year;
        }, BASELINE_YEAR),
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
        ['the copyright year is the one of the baseline'],
        ['i should match the home page screenshot'],
      );
    });
  });
}
