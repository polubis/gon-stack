import {
  closeFilters,
  openFilters,
  stepPeriod,
} from '@/modules/finance/__e2e__/period-filters';
import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from './test';
import { registerAndConfirm } from './mailbox';
import { localDay } from '@/shared/date/date';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';
import { categoryRow, expenseRow } from './locators';

/**
 * Parka features against the real Supabase (Postgres) backend, one focused test
 * per feature. Every test registers its own account (which starts with no data)
 * and proves changes round-trip through the database under row-level security:
 * each write is awaited before the page is reloaded.
 */

const PASSWORD = 'secret123';

/** Unique per run, also when one worker repeats a test. */
const newEmail = () => `e2e-backend-${crypto.randomUUID()}@parka.test`;

const emails = new WeakMap<Page, string>();

/** Lets the held first read of the categories reach the page. */
const lateReads = new WeakMap<Page, () => Promise<void>>();

const CATEGORY = {
  id: 'e2e-cat',
  name: 'Kultura',
  icon: 'star',
  color: '#ff0000',
};

/** Dated today, so the current month of every view includes it. */
const expense = (id: string, merchant: string, amount: number) => ({
  id,
  merchant,
  date: localDay(new Date()),
  amount,
  categoryId: CATEGORY.id,
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
});

/** A day in the middle of the previous month. */
const lastMonthDay = (): string => {
  const day = new Date();
  day.setDate(1);
  day.setDate(-14);
  return localDay(day);
};

/** Stores data through the API, which shares the browser's session cookies. */
const store = async (page: Page, path: string, data: object) => {
  const res = await page.request.post(path, { data });
  expect(res.status()).toBe(201);
};

/** The write of one entity; await it before leaving the page. */
const written = (page: Page, method: string, path: string, status = 200) =>
  page.waitForResponse(
    (r) =>
      r.url().includes(path) &&
      r.request().method() === method &&
      r.status() === status,
  );

const openAccountMenu = async ({ getByE2e }: Ctx) =>
  getByE2e('account-menu:trigger').filter({ visible: true }).click();

const commands = {
  'i register a new account': async (ctx) => {
    const email = newEmail();
    emails.set(ctx.page, email);
    await registerAndConfirm(ctx, email, PASSWORD);
    await expect(ctx.getByE2e('finance:total')).toBeVisible();
  },
  'i register and stay on the tour': async (ctx) => {
    await registerAndConfirm(ctx, newEmail(), PASSWORD, true);
  },
  'i have a category': async ({ page }) => {
    await store(page, API_ROUTER.categories(), CATEGORY);
  },
  'i have an expense': async ({ page }, merchant: string, amount: number) => {
    await store(
      page,
      API_ROUTER.expenses(),
      expense(`e2e-exp-${merchant}`, merchant, amount),
    );
  },
  'i have an expense from last month': async (
    { page },
    merchant: string,
    amount: number,
  ) => {
    await store(page, API_ROUTER.expenses(), {
      ...expense(`e2e-exp-${merchant}`, merchant, amount),
      date: lastMonthDay(),
    });
  },
  'i open': async ({ page }, path: string) => {
    await page.goto(path);
  },
  'i reload': async ({ page }) => {
    await page.reload();
  },

  'the tour greets me': async ({ getByE2e }) => {
    await expect(getByE2e('finance-tour:dialog')).toBeVisible();
    await expect(getByE2e('walkthrough:title')).toHaveText('Witaj w Parce');
  },
  'i walk the tour to the end': async ({ getByE2e }) => {
    const title = getByE2e('walkthrough:title');
    await getByE2e('walkthrough:primary').click();
    await getByE2e('walkthrough:prev').click();
    await expect(title).toHaveText('Witaj w Parce');
    await getByE2e('walkthrough:chapter:Konto').click();
    await expect(title).toHaveText('Powiadomienia');
    // Last chapter: next until the final step closes the tour.
    const dialog = getByE2e('finance-tour:dialog');
    while (await dialog.isVisible()) {
      const step = await title.textContent();
      await getByE2e('walkthrough:primary').click();
      await expect(title.filter({ hasText: step! })).toHaveCount(0);
    }
  },
  'the tour stays away': async ({ page, getByE2e }) => {
    await expect(getByE2e('finance:total')).toBeVisible();
    await expect(getByE2e('finance-tour:dialog')).toBeHidden();
    expect(new URL(page.url()).searchParams.getAll('modal')).toEqual([]);
  },

  'i am on the current month': async ({ getByE2e }) => {
    await openFilters(getByE2e);
    await expect(getByE2e('period-control:next')).toBeDisabled();
    await closeFilters(getByE2e);
  },
  'i go to the previous month': async ({ getByE2e }) => {
    await openFilters(getByE2e);
    await getByE2e('period-control:prev').click();
    await expect(getByE2e('period-control:next')).toBeEnabled();
    await closeFilters(getByE2e);
  },
  'i go to the next month': ({ getByE2e }) => stepPeriod(getByE2e, 'next'),

  'i see the expense': async ({ getByE2ePrefix }, merchant: string) => {
    await expect(expenseRow(getByE2ePrefix, merchant)).toBeVisible();
  },
  'i do not see the expense': async (
    { getByE2e, getByE2ePrefix },
    merchant: string,
  ) => {
    await expect(getByE2e('finance:total')).toBeVisible();
    await expect(expenseRow(getByE2ePrefix, merchant)).toHaveCount(0);
  },
  'i add an expense with a product': async (
    { page, getByE2e, getByE2ePrefix },
    merchant: string,
  ) => {
    await getByE2e('expense-form:merchant').fill(merchant);
    await getByE2e('expense-form:add-product').click();
    await getByE2ePrefix('expense-form:product-name:').fill('Chleb razowy');
    await getByE2ePrefix('expense-form:product-price:').fill('3.20');
    await getByE2e('expense-form:product-done').click();
    await Promise.all([
      written(page, 'POST', API_ROUTER.expenses(), 201),
      getByE2e('expense-form:save').click(),
    ]);
    // The form is kept in the URL: leave only once it closed.
    await expect(getByE2e('expense-form:form')).toHaveCount(0);
  },
  'i rename the expense': async (
    { page, getByE2e, getByE2ePrefix },
    from: string,
    to: string,
  ) => {
    await expenseRow(getByE2ePrefix, from).click();
    await getByE2e('finance:edit').click();
    await expect(getByE2e('expense-form:merchant')).toHaveValue(from);
    await getByE2e('expense-form:merchant').fill(to);
    await Promise.all([
      written(page, 'PUT', API_ROUTER.expenses()),
      getByE2e('expense-form:save').click(),
    ]);
    // The form is kept in the URL: leave only once it closed.
    await expect(getByE2e('expense-form:form')).toHaveCount(0);
  },
  'i delete the expense': async (
    { page, getByE2e, getByE2ePrefix },
    merchant: string,
  ) => {
    await expenseRow(getByE2ePrefix, merchant).click();
    await getByE2e('finance:delete').click();
    await Promise.all([
      written(page, 'DELETE', API_ROUTER.expenses()),
      getByE2e('finance:delete-confirm').click(),
    ]);
  },

  'i have no categories yet': async ({ getByE2e }) => {
    // Also means the first read is done: a later one cannot undo my write.
    await expect(getByE2e('categories:empty')).toBeVisible();
  },
  'i add the suggested groceries category': async ({ page, getByE2e }) => {
    await Promise.all([
      written(page, 'POST', API_ROUTER.categories(), 201),
      getByE2e('categories:add-default:groceries').click(),
    ]);
  },
  'my category list answers late': async ({ page }) => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let held = false;
    await page.route(`**${API_ROUTER.categories()}`, async (route) => {
      if (held || route.request().method() !== 'GET') return route.fallback();
      held = true;
      // Read from the database now, answered only after the save.
      const response = await route.fetch();
      await gate;
      await route.fulfill({ response });
    });
    lateReads.set(page, async () => {
      const answered = page.waitForResponse(
        (r) =>
          r.url().endsWith(API_ROUTER.categories()) &&
          r.request().method() === 'GET',
      );
      release();
      await answered;
    });
  },
  'i save a new category before the list arrives': async (
    { page, getByE2e },
    name: string,
  ) => {
    await getByE2e('categories:form-name').fill(name);
    await Promise.all([
      written(page, 'POST', API_ROUTER.categories(), 201),
      getByE2e('categories:form-save').click(),
    ]);
  },
  'the late list arrives': async ({ page }) => {
    await lateReads.get(page)!();
  },
  'i add the category': async ({ page, getByE2e }, name: string) => {
    await getByE2e('categories:add').click();
    await getByE2e('categories:form-name').fill(name);
    await Promise.all([
      written(page, 'POST', API_ROUTER.categories(), 201),
      getByE2e('categories:form-save').click(),
    ]);
  },
  'i see the categories': async ({ getByE2ePrefix }, ...names: string[]) => {
    for (const name of names)
      await expect(categoryRow(getByE2ePrefix, name)).toBeVisible();
  },

  'the report totals': async ({ getByE2e }, total: string) => {
    await expect(getByE2e('reports:total')).toContainText(total);
  },
  'the report csv downloads': async ({ page, getByE2e }) => {
    const [csv] = await Promise.all([
      page.waitForEvent('download'),
      getByE2e('reports:download-csv').click(),
    ]);
    expect(csv.suggestedFilename()).toMatch(/\.csv$/);
  },

  'i set a category limit': async (
    { page, getByE2e },
    category: string,
    amount: string,
  ) => {
    await getByE2e('finance:limits-manage').click();
    await getByE2e('finance:limits-dialog-add').click();
    await getByE2e('finance:limit-form-category').click();
    await page.getByRole('option', { name: category }).click();
    await getByE2e('finance:limit-form-amount').fill(amount);
    await Promise.all([
      written(page, 'POST', API_ROUTER.limits(), 201),
      getByE2e('finance:limit-form-save').click(),
    ]);
    await expect(getByE2e('finance:limit-form')).toHaveCount(0);
  },
  'the limits list shows': async ({ getByE2e }, ...texts: string[]) => {
    for (const text of texts)
      await expect(getByE2e('finance:limits-dialog-list')).toContainText(text);
  },

  'i rename my profile': async (ctx, name: string) => {
    await openAccountMenu(ctx);
    await ctx.getByE2e('account-menu:edit').click();
    await ctx.getByE2e('settings:profile-name').fill(name);
    await Promise.all([
      written(ctx.page, 'PUT', API_ROUTER.settings()),
      ctx.getByE2e('settings:save-profile').click(),
    ]);
  },
  // The menu is kept in the URL, so a reload brings it back open.
  'the account menu still shows': async (ctx, name: string) => {
    await expect(ctx.getByE2e('account-menu:name')).toHaveText(name);
  },

  'my data export has': async ({ page, getByE2e }, text: string) => {
    const [dump] = await Promise.all([
      page.waitForEvent('download'),
      getByE2e('data-export:run').click(),
    ]);
    expect(dump.suggestedFilename()).toMatch(/\.csv$/);
    await expect(getByE2e('data-export:done')).toBeVisible();
    const chunks = await (await dump.createReadStream()).toArray();
    expect(Buffer.concat(chunks).toString()).toContain(text);
  },

  'i sign out': async (ctx) => {
    await openAccountMenu(ctx);
    await ctx.getByE2e('account-menu:logout').click();
    await Promise.all([
      ctx.page.waitForURL(`**${APP_ROUTER.signIn()}`),
      ctx.getByE2e('account-menu:logout-confirm').click(),
    ]);
  },
  'i sign back in': async ({ page, getByE2e }) => {
    await getByE2e('auth:email').fill(emails.get(page)!);
    await getByE2e('auth:password').fill(PASSWORD);
    await getByE2e('auth:submit').click();
    await page.waitForURL(`**${APP_ROUTER.finance()}`);
  },
} satisfies CommandRegistry<Ctx>;

test('a new account sees the finance tour only once', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register and stay on the tour'],
    ['the tour greets me'],
    ['i walk the tour to the end'],
    ['i reload'],
    ['the tour stays away'],
  );
});

test('month navigation reads other months from the database', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i have a category'],
    ['i have an expense from last month', 'Sklep Dawny', 12],
    ['i reload'],
    ['i am on the current month'],
    ['i do not see the expense', 'Sklep Dawny'],
    ['i go to the previous month'],
    ['i see the expense', 'Sklep Dawny'],
    ['i go to the next month'],
    ['i am on the current month'],
    ['i do not see the expense', 'Sklep Dawny'],
  );
});

test('suggested and own categories survive a reload', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i open', APP_ROUTER.categories()],
    ['i have no categories yet'],
    ['i add the suggested groceries category'],
    ['i add the category', 'Kultura'],
    ['i see the categories', 'Spożywcze', 'Kultura'],
    ['i reload'],
    ['i see the categories', 'Spożywcze', 'Kultura'],
  );
});

test('a category saved while the list loads stays on it', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i have a category'],
    ['my category list answers late'],
    ['i open', APP_ROUTER.categoryNew()],
    ['i save a new category before the list arrives', 'Podróże'],
    ['the late list arrives'],
    ['i see the categories', 'Kultura', 'Podróże'],
  );
});

test('an added expense survives a reload', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i have a category'],
    ['i open', APP_ROUTER.newExpense()],
    ['i add an expense with a product', 'Sklep E2E'],
    ['i see the expense', 'Sklep E2E'],
    ['i reload'],
    ['i see the expense', 'Sklep E2E'],
  );
});

test('an edited and then deleted expense stays so', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i have a category'],
    ['i have an expense', 'Sklep Stary', 12],
    ['i reload'],
    ['i rename the expense', 'Sklep Stary', 'Sklep Nowy'],
    ['i reload'],
    ['i see the expense', 'Sklep Nowy'],
    ['i delete the expense', 'Sklep Nowy'],
    ['i do not see the expense', 'Sklep Nowy'],
    ['i reload'],
    ['i do not see the expense', 'Sklep Nowy'],
  );
});

test('the report totals stored expenses and downloads a csv', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i have a category'],
    ['i have an expense', 'Sklep A', 12],
    ['i have an expense', 'Sklep B', 30],
    ['i open', APP_ROUTER.reports()],
    ['the report totals', '42'],
    ['the report csv downloads'],
  );
});

test('a category limit survives a reload', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i have a category'],
    ['i reload'],
    ['i set a category limit', 'Kultura', '450'],
    ['i reload'],
    ['the limits list shows', 'Kultura', '450'],
  );
});

test('a new profile name survives a reload', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i rename my profile', 'Anna Backendowa'],
    ['i reload'],
    ['the account menu still shows', 'Anna Backendowa'],
  );
});

test('the data export holds stored expenses', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i have a category'],
    ['i have an expense', 'Sklep Eksport', 12],
    ['i open', APP_ROUTER.dataExport()],
    ['my data export has', 'Sklep Eksport'],
  );
});

test('data is still there after signing out and back in', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register a new account'],
    ['i have a category'],
    ['i have an expense', 'Sklep Trwały', 12],
    ['i reload'],
    ['i sign out'],
    ['i sign back in'],
    ['i see the expense', 'Sklep Trwały'],
    ['i open', APP_ROUTER.categories()],
    ['i see the categories', 'Kultura'],
  );
});
