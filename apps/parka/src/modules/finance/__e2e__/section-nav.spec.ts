import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { installBackend } from './fake-backend';

const NAMES = ['Wydatki', 'Przychody', 'Inwestycje'];

const commands = {
  'i open the finance on the narrowest phone': async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.finance());
    await page.waitForLoadState('networkidle');
  },
  'every section tab shows its whole name': async ({ page }) => {
    for (const name of NAMES) {
      const tab = page.getByRole('tab', { name });
      await expect(tab).toBeVisible();
      const cut = await tab.evaluate((el) => el.scrollWidth > el.clientWidth);
      expect(cut, name).toBe(false);
    }
  },
  'i switch to investments': async ({ page }) => {
    await page.getByRole('tab', { name: 'Inwestycje' }).click();
  },
  'the highlight settles exactly under the chosen tab': async ({
    page,
    getByE2e,
  }) => {
    const tab = page.getByRole('tab', { name: 'Inwestycje' });
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect
      .poll(async () => {
        const [a, b] = await Promise.all([
          tab.boundingBox(),
          getByE2e('finance:section-indicator').boundingBox(),
        ]);
        return [a!.x - b!.x, a!.y - b!.y, a!.width - b!.width].map((n) =>
          Math.round(n),
        );
      })
      .toEqual([0, 0, 0]);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('finance section tabs', () => {
  test('fit the narrowest phone', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance on the narrowest phone'],
      ['every section tab shows its whole name'],
    );
  });

  test('move the highlight under the chosen tab', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance on the narrowest phone'],
      ['i switch to investments'],
      ['the highlight settles exactly under the chosen tab'],
    );
  });
});
