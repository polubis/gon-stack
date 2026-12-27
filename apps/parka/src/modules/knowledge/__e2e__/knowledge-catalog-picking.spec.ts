import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { APP_ROUTER } from '@/shared/router/routes';

/** Catalog controls show up only once there is something to switch between. */

const EMAIL = `e2e-catalog-picking-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';

let pickerHeight = 0;

const commands = {
  'i open the knowledge screen of a new account': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, PASSWORD);
    await ctx.page.goto(APP_ROUTER.knowledge());
  },

  'the catalog is plain text': async ({ getByE2e }, name: string) => {
    await expect(getByE2e('knowledge:catalog-label')).toHaveText(name);
    await expect(getByE2e('knowledge:catalog-picker')).toHaveCount(0);
    await expect(getByE2e('knowledge:catalog-prev')).toHaveCount(0);
    await expect(getByE2e('knowledge:catalog-next')).toHaveCount(0);
    const box = await getByE2e('knowledge:catalog-label').boundingBox();
    pickerHeight = box!.height;
  },

  'the catalog controls are there': async ({ getByE2e }) => {
    await expect(getByE2e('knowledge:catalog-prev')).toBeEnabled();
    await expect(getByE2e('knowledge:catalog-next')).toBeEnabled();
    await expect(getByE2e('knowledge:catalog-picker')).toBeEnabled();
    const box = await getByE2e('knowledge:catalog-picker').boundingBox();
    expect(box!.height).toBe(pickerHeight);
  },

  'the filters offer a catalog': async ({ getByE2e }, offered: boolean) => {
    await getByE2e('knowledge:filters-open').click();
    await expect(getByE2e('knowledge:filters-drawer')).toBeVisible();
    await expect(getByE2e('knowledge:filters-catalog-picker')).toHaveCount(
      offered ? 1 : 0,
    );
    await getByE2e('knowledge:filters-apply').click();
    await expect(getByE2e('knowledge:filters-drawer')).toBeHidden();
  },

  'i add a catalog': async ({ page, getByE2e }, name: string) => {
    await getByE2e('knowledge:add-trigger').click();
    await getByE2e('knowledge:add-option:catalogs').click();
    await getByE2e('knowledge:list-add').click();
    await getByE2e('knowledge:catalog-name').fill(name);
    await getByE2e('knowledge:catalog-save').click();
    await expect(getByE2e('knowledge:catalog-dialog')).toBeHidden();
    await page.keyboard.press('Escape');
  },
} satisfies CommandRegistry<Ctx>;

test('the catalog controls appear with the second catalog', async ({
  page,
  getByE2e,
  getByE2ePrefix,
}) => {
  await interpreter(commands, { page, getByE2e, getByE2ePrefix })(
    ['i open the knowledge screen of a new account'],
    ['the catalog is plain text', 'Brak katalogów'],
    ['the filters offer a catalog', false],
    ['i add a catalog', 'SQL'],
    ['the catalog is plain text', 'SQL'],
    ['the filters offer a catalog', false],
    ['i add a catalog', 'Git'],
    ['the catalog controls are there'],
    ['the filters offer a catalog', true],
  );
});
