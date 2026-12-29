import { expect, type Locator, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

const FOOD = { id: 'c-food', name: 'Jedzenie', icon: 'cart', color: '#0f7a4f' };
const MAX_TABS = 15;

/** Saving a category fails until `recover` is called. */
const failingSaves = async (page: Page) => {
  let failing = true;
  await page.route('**/api/categories/', (route) =>
    failing && route.request().method() === 'POST'
      ? route.fulfill({
          status: 500,
          json: { code: 500, type: 'internal-server', message: 'Boom' },
        })
      : route.fallback(),
  );
  return () => {
    failing = false;
  };
};

let recover = () => {};

/** Presses Tab until the element holds focus; fails when it never does. */
const tabTo = async (page: Page, target: Locator) => {
  for (let press = 0; press < MAX_TABS; press += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
};

const commands = {
  'saving a category fails and my category list is open': async ({
    page,
    getByE2e,
  }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [FOOD],
      expenses: [],
      limits: [],
      recurring: [],
    });
    recover = await failingSaves(page);
    await page.goto(`${APP_ROUTER.finance()}?modal=categories-list`);
    await expect(getByE2e('categories:row:c-food')).toBeVisible();
  },
  'i add "Kultura" with the keyboard': async ({ getByE2e }) => {
    await getByE2e('categories:add').press('Enter');
    await getByE2e('categories:form-name').fill('Kultura');
    await getByE2e('categories:form-save').press('Enter');
    await expect(getByE2e('categories:toast')).toBeVisible();
    await expect(getByE2e('categories:new-dialog')).toHaveCount(0);
    await expect(getByE2e('ui:toast-retry')).toBeVisible();
  },
  'i stack the new category form over the list': async ({ getByE2e }) => {
    await getByE2e('categories:add').press('Enter');
    await expect(getByE2e('categories:new-dialog')).toBeVisible();
  },
  'i close the error with the keyboard': async ({ page, getByE2e }) => {
    await tabTo(page, getByE2e('ui:toast-close'));
    await page.keyboard.press('Enter');
  },
  'the server works again': async () => recover(),
  'i retry with the keyboard': async ({ page, getByE2e }) => {
    await tabTo(page, getByE2e('ui:toast-retry'));
    await page.keyboard.press('Enter');
  },
  'the error is gone and the list is still open': async ({ getByE2e }) => {
    await expect(getByE2e('categories:toast')).toHaveCount(0);
    await expect(getByE2e('categories:list-dialog')).toBeVisible();
  },
  '"Kultura" is on the list': async ({ getByE2e }) => {
    await expect(getByE2e('categories:list')).toContainText('Kultura');
  },
  'both modals are still open': async ({ getByE2e }) => {
    await expect(getByE2e('categories:toast')).toHaveCount(0);
    await expect(getByE2e('categories:list-dialog')).toBeAttached();
    await expect(getByE2e('categories:new-dialog')).toBeVisible();
  },
  'focus is inside the top modal': async ({ getByE2e }) => {
    await expect(
      getByE2e('categories:new-dialog').locator(':focus'),
    ).toHaveCount(1);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('error toast over a modal, keyboard only', () => {
  test('retry runs the action and keeps the modal', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['saving a category fails and my category list is open'],
      ['i add "Kultura" with the keyboard'],
      ['the server works again'],
      ['i retry with the keyboard'],
      ['the error is gone and the list is still open'],
      ['"Kultura" is on the list'],
    );
  });

  test('closing it keeps stacked modals and their focus', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['saving a category fails and my category list is open'],
      ['i add "Kultura" with the keyboard'],
      ['i stack the new category form over the list'],
      ['i close the error with the keyboard'],
      ['both modals are still open'],
      ['focus is inside the top modal'],
    );
  });
});
