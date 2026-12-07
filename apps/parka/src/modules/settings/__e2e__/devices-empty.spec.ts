import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/dashboard/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

const WIDTHS = [320, 480, 640, 768, 1024, 1280, 1440, 1920] as const;

const commands = {
  'i open the settings with no known device': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.settings());
  },
  'devices show an empty state with an action': async ({ getByE2e }) => {
    const empty = getByE2e('settings:devices-empty');
    await expect(empty).toContainText('Brak urządzeń');
    await expect(getByE2e('settings:devices-empty-new-expense')).toBeVisible();
  },
  'the page does not scroll sideways': async ({ page }) => {
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  },
  'i press add expense': async ({ getByE2e }) => {
    await getByE2e('settings:devices-empty-new-expense').click();
  },
  'the new expense form opens': async ({ page }) => {
    await expect(page).toHaveURL(/\/app\/expenses\/new\//);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('empty devices', () => {
  for (const width of WIDTHS) {
    test(`offers adding the first expense at ${width}px`, async ({
      e2e,
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await interpreter(commands, e2e)(
        ['i open the settings with no known device'],
        ['devices show an empty state with an action'],
        ['the page does not scroll sideways'],
        ['i press add expense'],
        ['the new expense form opens'],
      );
    });
  }
});
