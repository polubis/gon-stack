import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { APP_ROUTER } from '@/shared/router/routes';

/** Catalog controls are enabled only once there is something to switch between. */

const EMAIL = `e2e-catalog-picking-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';

const commands = {
  'i open the knowledge screen of a new account': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, PASSWORD);
    await ctx.page.goto(APP_ROUTER.knowledge());
  },

  'the catalog controls are disabled': async ({ getByE2e }, name: string) => {
    await expect(getByE2e('knowledge:catalog-label')).toHaveText(name);
    await expect(getByE2e('knowledge:catalog-prev')).toBeDisabled();
    await expect(getByE2e('knowledge:catalog-picker')).toBeDisabled();
    await expect(getByE2e('knowledge:catalog-next')).toBeDisabled();
  },

  'the catalog controls are enabled': async ({ getByE2e }) => {
    await expect(getByE2e('knowledge:catalog-prev')).toBeEnabled();
    await expect(getByE2e('knowledge:catalog-picker')).toBeEnabled();
    await expect(getByE2e('knowledge:catalog-next')).toBeEnabled();
  },

  'the filters catalog picker is': async (
    { getByE2e },
    state: 'enabled' | 'disabled',
  ) => {
    await getByE2e('knowledge:filters-open').click();
    await expect(getByE2e('knowledge:filters-drawer')).toBeVisible();
    await expect(getByE2e('knowledge:filters-catalog-picker')).toBeEnabled({
      enabled: state === 'enabled',
    });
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

test('the second catalog enables the catalog controls', async ({
  page,
  getByE2e,
  getByE2ePrefix,
}) => {
  await interpreter(commands, { page, getByE2e, getByE2ePrefix })(
    ['i open the knowledge screen of a new account'],
    ['the catalog controls are disabled', 'Brak katalogów'],
    ['the filters catalog picker is', 'disabled'],
    ['i add a catalog', 'SQL'],
    ['the catalog controls are disabled', 'SQL'],
    ['the filters catalog picker is', 'disabled'],
    ['i add a catalog', 'Git'],
    ['the catalog controls are enabled'],
    ['the filters catalog picker is', 'enabled'],
  );
});
