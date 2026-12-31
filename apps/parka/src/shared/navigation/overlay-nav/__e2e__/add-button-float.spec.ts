import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

const FAB = 'finance:expense-fab';

/** How far the page scroll area reaches below the top of the add button. */
const overlap = (page: Page): Promise<number> =>
  page.evaluate((id) => {
    const scroll =
      document.getElementById('fab-layer')!.previousElementSibling!;
    const button = document.querySelector(`[data-e2e="${id}"]`)!;
    return Math.round(
      scroll.getBoundingClientRect().bottom -
        button.getBoundingClientRect().top,
    );
  }, FAB);

/** Gap from the last card, scrolled to the end, down to the add button. */
const endGap = (page: Page): Promise<number> =>
  page.evaluate((id) => {
    const scroll =
      document.getElementById('fab-layer')!.previousElementSibling!;
    scroll.scrollTop = scroll.scrollHeight;
    const main = scroll.querySelector('main')!;
    const bottom =
      main.getBoundingClientRect().bottom -
      parseFloat(getComputedStyle(main).paddingBottom);
    const button = document.querySelector(`[data-e2e="${id}"]`)!;
    return Math.round(button.getBoundingClientRect().top - bottom);
  }, FAB);

const commands = {
  'i open the finance': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.finance());
    await expect(page.locator(`[data-e2e="${FAB}"]`)).toBeVisible();
  },
  'the page runs behind the add button': async ({ page }) => {
    await expect.poll(() => overlap(page)).toBeGreaterThan(0);
  },
  'the end of the page scrolls clear of the add button': async ({ page }) => {
    await expect.poll(() => endGap(page)).toBeGreaterThanOrEqual(0);
  },
} satisfies CommandRegistry<Ctx>;

test.use({ viewport: { width: 375, height: 640 } });

test('the add button floats over the page', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i open the finance'],
    ['the page runs behind the add button'],
    ['the end of the page scrolls clear of the add button'],
  );
});
