import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

const FOOD = { id: 'c-food', name: 'Jedzenie', icon: 'cart', color: '#0f7a4f' };

const commands = {
  'my category list is open': async ({ page, getByE2e }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [FOOD],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(`${APP_ROUTER.finance()}?modal=categories-list`);
    await expect(getByE2e('categories:row:c-food')).toBeVisible();
  },
  'i stack the new category form over the list': async ({ getByE2e }) => {
    await getByE2e('categories:add').press('Enter');
    await expect(getByE2e('categories:new-dialog')).toBeFocused();
  },
  'i save "Kultura" with the keyboard': async ({ getByE2e }) => {
    await getByE2e('categories:form-name').fill('Kultura');
    await getByE2e('categories:form-save').press('Enter');
    await expect(getByE2e('categories:new-dialog')).toHaveCount(0);
  },
  'i press Escape': async ({ page, getByE2e }) => {
    await page.keyboard.press('Escape');
    await expect(getByE2e('categories:new-dialog')).toHaveCount(0);
  },
  'focus is back on the add button of the list': async ({ getByE2e }) => {
    await expect(getByE2e('categories:add')).toBeFocused();
  },
} satisfies CommandRegistry<Ctx>;

test.describe('new category form over the list, keyboard only', () => {
  test('saving returns focus to the opener', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['my category list is open'],
      ['i stack the new category form over the list'],
      ['i save "Kultura" with the keyboard'],
      ['focus is back on the add button of the list'],
    );
  });

  test('Escape returns focus to the opener', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['my category list is open'],
      ['i stack the new category form over the list'],
      ['i press Escape'],
      ['focus is back on the add button of the list'],
    );
  });
});
