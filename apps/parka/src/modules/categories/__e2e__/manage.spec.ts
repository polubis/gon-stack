import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

const FOOD = { id: 'c-food', name: 'Jedzenie', icon: 'cart', color: '#0f7a4f' };
const LIST_URL = /\/app\/categories\/$/;

const commands = {
  'i open my categories': async ({ page, getByE2e }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [FOOD],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.categories());
    await expect(getByE2e('categories:row:c-food')).toBeVisible();
  },
  'i add the category "Kultura"': async ({ getByE2e }) => {
    await getByE2e('categories:add').click();
    await getByE2e('categories:form-name').fill('Kultura');
    await getByE2e('categories:form-save').click();
  },
  'i open the food category': async ({ getByE2e }) => {
    await getByE2e('categories:row:c-food').click();
  },
  'i rename it to "Restauracje"': async ({ getByE2e }) => {
    await getByE2e('categories:form-name').fill('Restauracje');
    await getByE2e('categories:form-save').click();
  },
  'i ask to delete it': async ({ getByE2e }) => {
    await getByE2e('categories:form-delete').click();
  },
  'i confirm the deletion': async ({ getByE2e }) => {
    await getByE2e('categories:delete-confirm').click();
  },
  'i cancel with Escape': async ({ page }) => {
    await page.keyboard.press('Escape');
  },

  'i am back on a list with "Kultura"': async ({ page, getByE2e }) => {
    await expect(page).toHaveURL(LIST_URL);
    await expect(getByE2e('categories:list')).toContainText('Kultura');
  },
  'the list shows "Restauracje"': async ({ page, getByE2e }) => {
    await expect(page).toHaveURL(LIST_URL);
    await expect(getByE2e('categories:row:c-food')).toContainText(
      'Restauracje',
    );
  },
  'the edit form is still there': async ({ getByE2e }) => {
    await expect(getByE2e('categories:delete-dialog')).toHaveCount(0);
    await expect(getByE2e('categories:form-name')).toHaveValue('Jedzenie');
  },
  'the list is empty': async ({ page, getByE2e }) => {
    await expect(page).toHaveURL(LIST_URL);
    await expect(getByE2e('categories:empty')).toBeVisible();
  },
} satisfies CommandRegistry<Ctx>;

test('a new category appears on the list', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i open my categories'],
    ['i add the category "Kultura"'],
    ['i am back on a list with "Kultura"'],
  );
});

test('a renamed category shows its new name', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i open my categories'],
    ['i open the food category'],
    ['i rename it to "Restauracje"'],
    ['the list shows "Restauracje"'],
  );
});

test('a category is deleted only after confirming', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i open my categories'],
    ['i open the food category'],
    ['i ask to delete it'],
    ['i cancel with Escape'],
    ['the edit form is still there'],
    ['i ask to delete it'],
    ['i confirm the deletion'],
    ['the list is empty'],
  );
});
