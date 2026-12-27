import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from './test';
import { registerAndConfirm } from './mailbox';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';
import { categoryRow, expenseRow } from './locators';

/**
 * End-to-end verification that every Parka feature works against the real
 * Supabase (Postgres) backend.
 *
 * The flow registers a fresh account (which starts with no data), then exercises each feature and reloads the page to prove
 * the change round-tripped through the database under row-level security.
 */

const EMAIL = `e2e-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';

const open = async (page: Page, path: string): Promise<void> => {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(150);
};

/** Wait for a specific per-entity write to land. */
const synced = (page: Page, method: string, path: string, status = 200) =>
  page.waitForResponse(
    (r) =>
      r.url().includes(path) &&
      r.request().method() === method &&
      r.status() === status,
  );

const reload = async (page: Page): Promise<void> => {
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(150);
};

const commands = {
  'i register a new account': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, PASSWORD, true);
    await ctx.page.waitForLoadState('networkidle');
    await ctx.page.waitForTimeout(150);
  },

  'the finance tour greets the new account': async ({ getByE2e }) => {
    await expect(getByE2e('finance-tour:dialog')).toBeVisible();
    await expect(getByE2e('walkthrough:title')).toHaveText('Witaj w Parce');
  },
  'i walk the tour to the end': async ({ getByE2e }) => {
    await getByE2e('walkthrough:primary').click();
    await getByE2e('walkthrough:prev').click();
    await expect(getByE2e('walkthrough:title')).toHaveText('Witaj w Parce');
    await getByE2e('walkthrough:chapter:Konto').click();
    await expect(getByE2e('walkthrough:title')).toHaveText('Powiadomienia');
    await getByE2e('walkthrough:pause').click();
    await getByE2e('walkthrough:replay').click();
    // Last chapter: next until the final step closes the tour.
    while (await getByE2e('finance-tour:dialog').isVisible())
      await getByE2e('walkthrough:primary').click();
    await expect(getByE2e('finance-tour:dialog')).toBeHidden();
  },
  'the tour never comes back after a reload': async ({ getByE2e, page }) => {
    await reload(page);
    await expect(getByE2e('finance:total')).toBeVisible();
    await expect(getByE2e('finance-tour:dialog')).toBeHidden();
    expect(new URL(page.url()).searchParams.getAll('modal')).toEqual([]);
  },

  'the finance opens on the current month': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.finance());
    await expect(getByE2e('period-control:next')).toBeDisabled();
    await expect(getByE2e('finance:total')).toContainText('zł');
  },
  'month navigation reads other months from the db': async ({ getByE2e }) => {
    await getByE2e('period-control:prev').click();
    await expect(getByE2e('period-control:next')).toBeEnabled();
    await expect(getByE2e('finance:total')).toContainText('zł');
    await getByE2e('period-control:next').click();
    await expect(getByE2e('period-control:next')).toBeDisabled();
  },

  'i add suggested categories and they survive a reload': async ({
    page,
    getByE2e,
  }) => {
    await open(page, APP_ROUTER.categories());
    await Promise.all([
      synced(page, 'POST', API_ROUTER.categories(), 201),
      getByE2e('categories:add-default:groceries').click(),
    ]);
    await expect(getByE2e('categories:row:groceries')).toContainText(
      'Spożywcze',
    );
    await reload(page);
    await expect(getByE2e('categories:row:groceries')).toContainText(
      'Spożywcze',
    );
  },
  'i create a category and it survives a reload': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await open(page, APP_ROUTER.categories());
    await getByE2e('categories:form-name').fill('Kultura');
    await Promise.all([
      synced(page, 'POST', API_ROUTER.categories(), 201),
      getByE2e('categories:form-save').click(),
    ]);
    await expect(categoryRow(getByE2ePrefix, 'Kultura')).toBeVisible();
    await reload(page);
    await expect(categoryRow(getByE2ePrefix, 'Kultura')).toBeVisible();
  },

  'i add an expense with a product and save it': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await open(page, APP_ROUTER.newExpense());
    await expect(getByE2e('expense-form:form')).toBeVisible();
    await getByE2e('expense-form:merchant').fill('Sklep E2E Backend');
    await getByE2e('expense-form:add-product').click();
    await getByE2ePrefix('expense-form:product-name:').fill('Chleb razowy');
    await getByE2ePrefix('expense-form:product-price:').fill('3.20');
    await getByE2e('expense-form:save').click();
    await page.waitForURL(`**${APP_ROUTER.finance()}**`);
    await expect(expenseRow(getByE2ePrefix, 'Sklep E2E Backend')).toBeVisible();
    await reload(page);
    await expect(expenseRow(getByE2ePrefix, 'Sklep E2E Backend')).toBeVisible();
  },

  'i update and delete an expense': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await open(page, APP_ROUTER.finance());
    await expenseRow(getByE2ePrefix, 'Sklep E2E Backend').click();
    await expect(getByE2e('finance:detail')).toBeVisible();
    await getByE2e('finance:edit').click();
    await page.waitForURL('**/app/expenses/edit/**');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(150);
    await getByE2e('expense-form:merchant').fill('Sklep Nowy');
    await Promise.all([
      synced(page, 'PUT', API_ROUTER.expenses()),
      getByE2e('expense-form:save').click(),
    ]);
    await page.waitForURL(`**${APP_ROUTER.finance()}**`);
    await expect(expenseRow(getByE2ePrefix, 'Sklep Nowy')).toBeVisible();
    await reload(page);
    await expect(expenseRow(getByE2ePrefix, 'Sklep Nowy')).toBeVisible();

    await expenseRow(getByE2ePrefix, 'Sklep Nowy').click();
    await getByE2e('finance:delete').click();
    await Promise.all([
      synced(page, 'DELETE', API_ROUTER.expenses()),
      getByE2e('finance:delete-confirm').click(),
    ]);
    await expect(expenseRow(getByE2ePrefix, 'Sklep Nowy')).toHaveCount(0);
    await reload(page);
    await expect(expenseRow(getByE2ePrefix, 'Sklep Nowy')).toHaveCount(0);
  },

  'the finance exposes the month summary': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.finance());
    await expect(getByE2e('finance:transactions')).toBeVisible();
    await expect(getByE2e('finance:total')).toContainText('zł');
  },
  'the report totals and downloads a csv': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.reports());
    await expect(getByE2e('reports:total')).toContainText('zł');
    const [csv] = await Promise.all([
      page.waitForEvent('download'),
      getByE2e('reports:download-csv').click(),
    ]);
    expect(csv.suggestedFilename()).toMatch(/\.csv$/);
  },

  'i create a category limit': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.finance());
    await getByE2e('finance:limits-manage').click();
    await getByE2e('finance:limits-dialog-add').click();
    await getByE2e('finance:limit-form-amount').fill('450');
    await Promise.all([
      synced(page, 'POST', API_ROUTER.limits(), 201),
      getByE2e('finance:limit-form-save').click(),
    ]);
    await expect(getByE2e('finance:limit-form')).toHaveCount(0);
    await reload(page);
    await expect(getByE2e('finance:limits-dialog-list')).toContainText(
      'Spożywcze',
    );
  },

  'i update my settings profile': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.finance());
    await getByE2e('account-menu:trigger').filter({ visible: true }).click();
    await getByE2e('account-menu:edit').click();
    await getByE2e('settings:profile-name').fill('Anna Backendowa');
    await Promise.all([
      synced(page, 'PUT', API_ROUTER.settings()),
      getByE2e('settings:save-profile').click(),
    ]);
    await reload(page);
    await expect(getByE2e('account-menu:name')).toHaveText('Anna Backendowa');
  },

  'data export downloads a csv': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.dataExport());
    const [dump] = await Promise.all([
      page.waitForEvent('download'),
      getByE2e('data-export:run').click(),
    ]);
    expect(dump.suggestedFilename()).toMatch(/\.csv$/);
    await expect(getByE2e('data-export:done')).toBeVisible();
  },

  'i sign out and sign back in': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.settings());
    await getByE2e('account-menu:trigger').filter({ visible: true }).click();
    await Promise.all([
      page.waitForURL(`**${APP_ROUTER.signIn()}`),
      getByE2e('account-menu:logout').click(),
    ]);
    await getByE2e('auth:email').fill(EMAIL);
    await getByE2e('auth:password').fill(PASSWORD);
    await getByE2e('auth:submit').click();
    await page.waitForURL(`**${APP_ROUTER.finance()}`);
  },
  'data persisted in postgres after sign back in': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await open(page, APP_ROUTER.finance());
    await getByE2e('account-menu:trigger').filter({ visible: true }).click();
    await expect(getByE2e('account-menu:name')).toHaveText('Anna Backendowa');
    await open(page, APP_ROUTER.categories());
    await expect(categoryRow(getByE2ePrefix, 'Kultura')).toBeVisible();
    await open(page, APP_ROUTER.finance());
    await expect(expenseRow(getByE2ePrefix, 'Sklep Nowy')).toHaveCount(0);
  },
} satisfies CommandRegistry<Ctx>;

// Skipped: see decisions/20261002-000000-none-parka-skip-backend-e2e.md
test.skip('every feature works against the real Supabase backend', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['the finance tour greets the new account'],
    ['i walk the tour to the end'],
    ['the tour never comes back after a reload'],
    ['the finance opens on the current month'],
    ['month navigation reads other months from the db'],
    ['i add suggested categories and they survive a reload'],
    ['i create a category and it survives a reload'],
    ['i add an expense with a product and save it'],
    ['i update and delete an expense'],
    ['the finance exposes the month summary'],
    ['the report totals and downloads a csv'],
    ['i create a category limit'],
    ['i update my settings profile'],
    ['data export downloads a csv'],
    ['i sign out and sign back in'],
    ['data persisted in postgres after sign back in'],
  );
});
