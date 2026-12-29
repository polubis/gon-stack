import { expect, type Locator, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

const MAX_TABS = 20;

/** Presses Tab until the element holds focus; fails when it never does. */
const tabTo = async (page: Page, target: Locator) => {
  for (let press = 0; press < MAX_TABS; press += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
};

const commands = {
  'a newer version is deployed and the finance is open': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.route('**/version.json', (route) =>
      route.fulfill({ json: { version: 'newer-deploy' } }),
    );
    await page.goto(`${APP_ROUTER.finance()}?modal=expenses`);
    await page.waitForLoadState('networkidle');
  },
  'the update notice is shown over the open modal': async ({ getByE2e }) => {
    await expect(getByE2e('finance:expenses-dialog')).toBeVisible();
    await expect(getByE2e('app-update:banner')).toBeVisible();
  },
  'i dismiss the update notice': async ({ getByE2e }) => {
    await getByE2e('app-update:dismiss').click();
  },
  'i reach the reload button with the keyboard': async ({ page, getByE2e }) => {
    await tabTo(page, getByE2e('app-update:refresh'));
  },
  'i dismiss the update notice with the keyboard': async ({
    page,
    getByE2e,
  }) => {
    await tabTo(page, getByE2e('app-update:dismiss'));
    await page.keyboard.press('Enter');
  },
  'focus is back inside the modal': async ({ getByE2e }) => {
    await expect(
      getByE2e('finance:expenses-dialog').locator(':focus'),
    ).toHaveCount(1);
  },
  'the notice is gone and the modal still responds': async ({
    page,
    getByE2e,
  }) => {
    await expect(getByE2e('app-update:banner')).toHaveCount(0);
    await expect(getByE2e('finance:expenses-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(getByE2e('finance:expenses-dialog')).toHaveCount(0);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('update notice over a modal', () => {
  test('dismissing it keeps the modal below usable', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['a newer version is deployed and the finance is open'],
      ['the update notice is shown over the open modal'],
      ['i dismiss the update notice'],
      ['the notice is gone and the modal still responds'],
    );
  });

  test('its actions are reachable by keyboard only', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['a newer version is deployed and the finance is open'],
      ['the update notice is shown over the open modal'],
      ['i reach the reload button with the keyboard'],
      ['i dismiss the update notice with the keyboard'],
      ['focus is back inside the modal'],
      ['the notice is gone and the modal still responds'],
    );
  });
});
