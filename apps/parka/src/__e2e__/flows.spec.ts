import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from './test';
import { categoryRow, expenseRow } from './locators';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';
import { signInAsTestUser } from './session';
import { stashReceiptPhoto } from './stash-receipt';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { stepPeriod } from '@/modules/finance/__e2e__/period-filters';
import { periodHeadingLabel } from '@/shared/period-control/domain/format';
import { currentPeriod } from '@/shared/period/period';

/**
 * Navigate and wait for the Astro islands on the page to hydrate before the
 * test starts clicking — `client:load` handlers attach a task after `load`.
 */
const open = async (page: Page, path: string): Promise<void> => {
  if (path.startsWith(APP_ROUTER.finance())) await signInAsTestUser(page);
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(200);
};

const yearMonth = (date: Date): string => date.toISOString().slice(0, 7);

/** Local `YYYY-MM-DDTHH:mm`, the value of a `datetime-local` input. */
const localInput = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const CATEGORY = {
  id: 'cat-1',
  name: 'Spożywcze',
  icon: 'cart',
  color: '#0f7a4f',
};

/**
 * Stubs every entity endpoint (empty unless overridden) so each module loads
 * deterministic rows through its own repository, without a real backend.
 */
const mockState = async (
  page: Page,
  rows: {
    recurring?: unknown[];
    categories?: unknown[];
    limits?: unknown[];
    expenses?: unknown[];
  } = {},
): Promise<void> => {
  const collections: [string, unknown[]][] = [
    [API_ROUTER.categories(), rows.categories ?? [CATEGORY]],
    [API_ROUTER.expenses(), rows.expenses ?? []],
    [API_ROUTER.limits(), rows.limits ?? []],
    [API_ROUTER.recurring(), rows.recurring ?? []],
    [API_ROUTER.notifications(), []],
  ];
  for (const [url, data] of collections) {
    await page.route(`**${url}**`, async (route) => {
      const request = route.request();
      const method = request.method();
      const body =
        method === 'GET'
          ? { code: 200, data }
          : method === 'POST'
            ? { code: 201, data: request.postDataJSON() }
            : method === 'PUT'
              ? { code: 200, data: request.postDataJSON() }
              : { code: 200, ok: true };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });
    });
  }
  await page.route(`**${API_ROUTER.settings()}**`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 200,
        data: {
          profile: { name: '' },
          notifications: {
            push: true,
            email: false,
            limitWarnings: true,
            receiptConfirmations: true,
            limitAlerts: true,
          },
          devices: [],
        },
      }),
    });
  });
};

const currentTotalByPage = new WeakMap<Page, string>();

const commands = {
  'i reach sign-up from the landing': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.home());
    // The cookie banner sits at the bottom, over the landing actions.
    await getByE2e('cookies:accept-all').click();
    await expect(getByE2e('cookies:banner')).toBeHidden();
    await getByE2e('home:primary').click();
    await page.waitForURL(`**${APP_ROUTER.signUp()}`);
    await expect(getByE2e('auth:main')).toBeVisible();
  },

  'i mock the finance totals': async ({ page }) => {
    // The finance counts totals from the expenses it reads, so give it one
    // expense per month with a deterministic amount.
    const current = new Date();
    const previous = new Date(
      Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - 1, 1),
    );
    const expense = (id: string, amount: number, at: string) => ({
      id,
      merchant: `Sklep ${id}`,
      date: `${at}-01T12:00:00Z`,
      amount,
      categoryId: CATEGORY.id,
      paymentMethod: 'Karta',
      isBill: false,
      source: 'manual',
      items: [],
    });
    await mockState(page, {
      expenses: [
        expense('current', 1234, yearMonth(current)),
        expense('previous', 999, yearMonth(previous)),
      ],
    });
  },
  'the finance shows the current month totals': async ({ page, getByE2e }) => {
    const current = new Date();
    await open(page, APP_ROUTER.finance());
    const today = current.toISOString().slice(0, 10);
    await expect(getByE2e('finance:period')).toHaveText(
      periodHeadingLabel(currentPeriod('month', today), today),
    );
    const total = await getByE2e('finance:total').textContent();
    currentTotalByPage.set(page, total ?? '');
  },
  'the previous month shows a different total': async ({ page, getByE2e }) => {
    await stepPeriod(getByE2e, 'prev');
    await expect(getByE2e('finance:total')).not.toHaveText(
      currentTotalByPage.get(page) ?? '',
    );
  },

  'the finance links to limits': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.finance());
    await page.evaluate(() => Object.assign(window, { spaMarker: true }));
    await getByE2e('finance:limit-link').click();
    await expect(getByE2e('finance:limits')).toBeInViewport();
    await expect(getByE2e('finance:limits')).toBeFocused();
    expect(
      await page.evaluate(() => 'spaMarker' in window),
      'navigation stays client-side',
    ).toBe(true);
  },

  'i add an expense from an uploaded receipt': async ({ page, getByE2e }) => {
    await mockState(page);
    await page.route(`**${API_ROUTER.scanReceipt()}**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            merchant: 'Testowy Sklep E2E',
            date: new Date().toISOString(),
            amount: 3.2,
            paymentMethod: 'Karta',
            items: [
              {
                name: 'Chleb',
                unitPrice: 3.2,
                quantity: 1,
                discount: 0,
                category: { status: 'assigned', categoryId: CATEGORY.id },
              },
            ],
          },
        }),
      }),
    );
    await stashReceiptPhoto(page);
    await open(page, APP_ROUTER.newExpense());

    await expect(getByE2e('expense-form:merchant')).toHaveValue(
      'Testowy Sklep E2E',
    );
    await expect(getByE2e('expense-form:total')).toContainText('3,20');
    await getByE2e('expense-form:save').click();
    await page.waitForURL(`**${APP_ROUTER.finance()}**`);
  },

  'i scan a receipt with several products': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await mockState(page);
    await page.route(`**${API_ROUTER.scanReceipt()}**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            merchant: 'Biedronka',
            date: '2026-09-15T12:00:00.000Z',
            amount: 11.2,
            paymentMethod: 'Karta',
            items: [
              {
                name: 'Chleb',
                unitPrice: 3.2,
                quantity: 1,
                discount: 0,
                category: { status: 'assigned', categoryId: CATEGORY.id },
              },
              {
                name: 'Mleko',
                unitPrice: 4.5,
                quantity: 2,
                discount: 1,
                category: { status: 'unknown', suggestion: 'Nabiał' },
              },
            ],
          },
        }),
      }),
    );
    await stashReceiptPhoto(page);
    await open(page, APP_ROUTER.newExpense());

    await expect(getByE2e('expense-form:merchant')).toHaveValue('Biedronka');
    await expect(getByE2e('expense-form:date')).toHaveValue(
      localInput(new Date('2026-09-15T12:00:00.000Z')),
    );
    await expect(getByE2e('expense-form:method')).toHaveValue('Karta');
    await expect(
      getByE2ePrefix('expense-form:product-toggle:').filter({
        hasText: 'Chleb',
      }),
    ).toBeVisible();
    await expect(
      getByE2ePrefix('expense-form:product-toggle:').filter({
        hasText: 'Mleko',
      }),
    ).toBeVisible();
    // 3,20 + 2 * 4,50 - 1,00 discount
    await expect(getByE2e('expense-form:total')).toContainText('11,20');
  },

  'i cannot save an expense before any category exists': async ({
    page,
    getByE2e,
  }) => {
    await mockState(page, { categories: [] });
    await open(page, APP_ROUTER.newExpense());

    await expect(getByE2e('expense-form:form')).toBeVisible();
    await expect(getByE2e('expense-form:no-categories')).toBeVisible();
    await expect(getByE2e('expense-form:save')).toBeDisabled();
  },

  'i keep what i typed while opening categories from the new expense form':
    async ({ page, getByE2e }) => {
      await mockState(page, { categories: [] });
      await open(page, APP_ROUTER.newExpense());
      await getByE2e('expense-form:merchant').fill('Piekarnia');

      await getByE2e('expense-form:no-categories-add').click();
      await expect(getByE2e('categories:list-dialog')).toBeVisible();
      await page.goBack();

      await expect(getByE2e('categories:list-dialog')).toHaveCount(0);
      await expect(getByE2e('expense-form:merchant')).toHaveValue('Piekarnia');
    },

  'i add a suggested category': async ({ page, getByE2e }) => {
    await mockState(page, { categories: [] });
    await open(page, APP_ROUTER.categories());
    await getByE2e('categories:add-default:groceries').click();
    await expect(getByE2e('categories:row:groceries')).toContainText(
      'Spożywcze',
    );
    await expect(getByE2e('categories:add-default:groceries')).toHaveCount(0);
  },

  'i add an expense manually with a product': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await mockState(page);
    await open(page, APP_ROUTER.newExpense());

    await expect(getByE2e('expense-form:form')).toBeVisible();
    await getByE2e('expense-form:merchant').fill('Sklep Ręczny');
    await getByE2e('expense-form:add-product').click();
    await getByE2ePrefix('expense-form:product-name:').fill('Chleb');
    const price = getByE2ePrefix('expense-form:product-price:');
    await price.pressSequentially('12,50');
    await expect(price).toHaveValue('12,50');
    await price.fill('');
    await expect(price).toHaveValue('');
    await price.pressSequentially('3,20');
    await expect(price).toHaveValue('3,20');
    await getByE2e('expense-form:product-done').click();
    await expect(getByE2e('expense-form:total')).toContainText('3,20');
    await getByE2e('expense-form:date').fill('2026-03-10T14:30');

    const request = page.waitForRequest(
      (r) => r.method() === 'POST' && r.url().includes(API_ROUTER.expenses()),
    );
    await getByE2e('expense-form:save').click();
    const saved = new Date((await request).postDataJSON().date as string);
    expect(saved.toISOString()).toBe(
      new Date(2026, 2, 10, 14, 30).toISOString(),
    );
    await page.waitForURL(`**${APP_ROUTER.finance()}**`);
  },

  'the expense form starts at the current date and time and requires it':
    async ({ page, getByE2e }) => {
      await mockState(page);
      const before = localInput(new Date());
      await open(page, APP_ROUTER.newExpense());

      const date = getByE2e('expense-form:date');
      await expect(date).toHaveAttribute('type', 'datetime-local');
      const value = await date.inputValue();
      expect(value >= before && value <= localInput(new Date())).toBe(true);
      await expect(date).toBeVisible();
      await expect(date).toHaveJSProperty('required', true);
    },

  'i confirm before a product is removed from an expense': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await mockState(page);
    await open(page, APP_ROUTER.newExpense());
    await getByE2e('expense-form:add-product').click();
    await getByE2ePrefix('expense-form:product-name:').fill('Chleb');

    await getByE2ePrefix('expense-form:product-remove:').click();
    await expect(getByE2e('expense-form:remove-product-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(getByE2ePrefix('expense-form:product-name:')).toHaveValue(
      'Chleb',
    );

    await getByE2ePrefix('expense-form:product-remove:').click();
    await getByE2e('expense-form:remove-product-confirm').click();
    await expect(getByE2e('expense-form:product-dialog')).toHaveCount(0);
    await expect(page.getByText('Produkty (0)')).toBeVisible();
  },

  'i cannot save a product without a name': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await mockState(page);
    await open(page, APP_ROUTER.newExpense());
    await getByE2e('expense-form:merchant').fill('Sklep');
    await getByE2e('expense-form:add-product').click();

    const name = getByE2ePrefix('expense-form:product-name:');
    await expect(name).toHaveValue('');
    await getByE2e('expense-form:product-done').click();
    await getByE2e('expense-form:save').click();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(page).toHaveURL(new RegExp(APP_ROUTER.newExpense()));
  },

  'i add an expense with products from different categories': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await mockState(page, {
      categories: [CATEGORY, { ...CATEGORY, id: 'cat-2', name: 'Rozrywka' }],
    });
    await open(page, APP_ROUTER.newExpense());
    await getByE2e('expense-form:merchant').fill('Sklep Mieszany');

    await getByE2e('expense-form:add-product').click();
    await getByE2ePrefix('expense-form:product-name:').fill('Bilet');
    await getByE2ePrefix('expense-form:product-price:').fill('25');
    await getByE2e('expense-form:product-done').click();
    await expect(getByE2e('expense-form:category')).toHaveText('Rozrywka');
    await getByE2e('expense-form:add-product').click();
    await getByE2ePrefix('expense-form:product-name:').fill('Chleb');
    await getByE2ePrefix('expense-form:product-category:').last().click();
    await getByE2ePrefix('ui:option:')
      .filter({ hasText: CATEGORY.name })
      .click();
    await getByE2e('expense-form:product-done').click();

    await expect(getByE2e('expense-form:category')).toHaveText(
      'Wiele kategorii',
    );
    const request = page.waitForRequest(
      (r) => r.method() === 'POST' && r.url().includes(API_ROUTER.expenses()),
    );
    await getByE2e('expense-form:save').click();
    expect((await request).postDataJSON()).toMatchObject({ categoryId: null });
  },

  'i add a recurring expense': async ({ page, getByE2e }) => {
    await mockState(page);
    await open(page, APP_ROUTER.newExpense());
    await getByE2e('expenses-management:kind-recurring').click();

    await getByE2e('expenses-management:recurring-name').fill('Netflix');
    await getByE2e('expenses-management:recurring-cost').fill('30');
    await getByE2e('expenses-management:recurring-save').click();
    await page.waitForURL(`**${APP_ROUTER.finance()}**`);
  },

  'i mock the expenses list': async ({ page }) => {
    await mockState(page);
    // Expenses section of the finance is backend-only (see modules/finance core/
    // facade) — stub categories/expenses so the view has deterministic rows
    // to assert against instead of relying on the removed local demo mode.
    const category = {
      id: 'cat-1',
      name: 'Rachunki',
      icon: 'receipt',
      color: '#4f46e5',
    };
    const billExpense = {
      id: 'exp-bill-1',
      merchant: 'Tauron — Energia',
      date: new Date().toISOString(),
      amount: 210.5,
      categoryId: category.id,
      paymentMethod: 'card',
      isBill: true,
      source: 'manual',
      items: [],
    };
    const funCategory = {
      id: 'cat-2',
      name: 'Rozrywka',
      icon: 'popcorn',
      color: '#c2410c',
    };
    const purchaseExpense = {
      id: 'exp-purchase-1',
      merchant: 'Kino Helios',
      date: new Date().toISOString(),
      amount: 45,
      categoryId: funCategory.id,
      paymentMethod: 'card',
      isBill: false,
      source: 'manual',
      items: [],
    };

    // Stateful: a saved change reloads the finance, so reads must reflect it.
    let expenses = [billExpense, purchaseExpense];

    await page.route(`**${API_ROUTER.categories()}**`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, data: [category, funCategory] }),
      });
    });
    await page.route(`**${API_ROUTER.expenses()}**`, async (route) => {
      const method = route.request().method();
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ code: 200, data: expenses }),
        });
        return;
      }
      if (method === 'PUT') {
        const saved = route.request().postDataJSON();
        expenses = expenses.map((e) => (e.id === saved.id ? saved : e));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: saved,
          }),
        });
        return;
      }
      if (method === 'DELETE') {
        const id = new URL(route.request().url()).pathname
          .split('/')
          .filter(Boolean)
          .pop();
        expenses = expenses.filter((e) => e.id !== id);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ code: 200, ok: true }),
        });
        return;
      }
      await route.continue();
    });
  },

  'expenses can be filtered by category': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await open(page, APP_ROUTER.finance());
    await getByE2e('finance:filter:cat-1').click();
    await expect(expenseRow(getByE2ePrefix, /^Tauron/)).toBeVisible();
    await expect(expenseRow(getByE2ePrefix, /^Kino Helios/)).toHaveCount(0);
  },

  'i open an expense on its edit page': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await open(page, APP_ROUTER.finance());
    await expenseRow(getByE2ePrefix, /^Kino Helios/).click();
    await expect(getByE2e('finance:detail')).toBeVisible();
    await getByE2e('finance:edit').click();
    await page.waitForURL('**/app/expenses/edit/**');
    await page.waitForLoadState('networkidle');
    await expect(getByE2e('expense-form:merchant')).toHaveValue('Kino Helios');
  },
  'i add a product and save the expense': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await getByE2e('expense-form:merchant').fill('Kino Nowe Horyzonty');
    await getByE2e('expense-form:add-product').click();
    await getByE2ePrefix('expense-form:product-name:').fill('Popcorn');
    await getByE2ePrefix('expense-form:product-price:').fill('12');
    await getByE2e('expense-form:product-done').click();
    await expect(getByE2e('expense-form:total')).toContainText('12,00');
    const saved = page.waitForRequest(
      (r) => r.method() === 'PUT' && r.url().includes(API_ROUTER.expenses()),
    );
    await getByE2e('expense-form:save').click();
    const body = (await saved).postDataJSON();
    expect(body.merchant).toBe('Kino Nowe Horyzonty');
    expect(body.items).toHaveLength(1);
    await page.waitForURL(`**${APP_ROUTER.finance()}**`);
  },
  'the saved product shows in the expense popup': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await page.waitForLoadState('networkidle');
    await expenseRow(getByE2ePrefix, /^Kino Nowe Horyzonty/).click();
    await expect(getByE2e('finance:detail')).toBeVisible();
    await expect(getByE2e('expense-form:merchant')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(getByE2e('finance:detail')).toHaveCount(0);
  },
  'i delete the updated expense': async ({ getByE2e, getByE2ePrefix }) => {
    await expenseRow(getByE2ePrefix, /^Kino Nowe Horyzonty/).click();
    await getByE2e('finance:delete').click();
    await getByE2e('finance:delete-confirm').click();
    await expect(expenseRow(getByE2ePrefix, 'Kino Nowe Horyzonty')).toHaveCount(
      0,
    );
  },

  'the finance shows the month summary': async ({ page, getByE2e }) => {
    await open(page, APP_ROUTER.finance());
    await expect(getByE2e('finance:total')).toBeVisible();
  },

  'i create an 80 percent category limit': async ({ page, getByE2e }) => {
    await mockState(page);
    await open(page, APP_ROUTER.finance());

    await getByE2e('finance:limits-manage').click();
    await getByE2e('finance:limits-dialog-add').click();
    await getByE2e('finance:limit-form-amount').fill('450');
    await getByE2e('finance:limit-form-save').click();
    await expect(getByE2e('finance:limit-form')).toHaveCount(0);
  },

  'i open a finance with a category limit': async ({ page }) => {
    await mockState(page, {
      limits: [
        {
          id: 'limit-1',
          scope: 'category',
          categoryId: CATEGORY.id,
          amount: 300,
          alertAt: 80,
        },
      ],
    });
    await open(page, APP_ROUTER.finance());
  },
  'i raise the category limit': async ({ getByE2e }) => {
    await getByE2e('finance:limits-manage').click();
    await getByE2e('finance:limit-edit:limit-1').click();
    await getByE2e('finance:limit-form-amount').fill('900');
    await getByE2e('finance:limit-form-save').click();
    await expect(getByE2e('finance:limit-form')).toHaveCount(0);
    await expect(getByE2e('finance:limits-dialog-list')).toContainText(
      '900,00',
    );
    await getByE2e('finance:dialog-close:finance:limits-dialog').click();
    await expect(getByE2e('finance:limits-dialog')).toHaveCount(0);
  },
  'i remove the category limit': async ({ getByE2e }) => {
    await getByE2e('finance:limits-manage').click();
    await getByE2e('finance:limit-edit:limit-1').click();
    await getByE2e('finance:limit-delete').click();
    await getByE2e('finance:delete-confirm').click();
    await expect(getByE2e('finance:limit-form')).toHaveCount(0);
    await expect(getByE2e('finance:limits-dialog-empty')).toBeVisible();
  },
  'a new category appears in the list': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await mockState(page);
    await open(page, APP_ROUTER.categories());
    await getByE2e('categories:add').click();
    await expect(page).toHaveURL(/\/categories\/new\//);
    await getByE2e('categories:form-save').click();
    await expect(getByE2e('categories:form-name-error')).toBeVisible();
    await getByE2e('categories:form-name').fill('Kultura');
    await getByE2e('categories:form-icons').click();
    await getByE2e('categories:form-icon-search').fill('kino');
    await getByE2e('categories:form-icon:film').click();
    await getByE2e('categories:form-save').click();
    await expect(page).toHaveURL(/\/app\/categories\/$/);
    await expect(categoryRow(getByE2ePrefix, 'Kultura')).toBeVisible();
  },
  'i edit a category on its own page': async ({ page, getByE2e }) => {
    await mockState(page);
    await open(page, APP_ROUTER.categories());
    await getByE2e('categories:row:cat-1').click();
    await expect(page).toHaveURL(/\/categories\/edit\/\?id=cat-1/);
    await expect(getByE2e('categories:form-header')).toBeVisible();
    await getByE2e('categories:form-name').fill('Jedzenie');
    await getByE2e('categories:form-save').click();
    await expect(getByE2e('categories:row:cat-1')).toContainText('Jedzenie');
  },
  'i delete a category on its own page': async ({ page, getByE2e }) => {
    await mockState(page);
    await open(page, APP_ROUTER.categoryEdit({ id: 'cat-1' }));
    await getByE2e('categories:form-delete').click();
    await getByE2e('categories:delete-confirm').click();
    await expect(page).toHaveURL(/\/app\/categories\/$/);
    await expect(getByE2e('categories:row:cat-1')).toHaveCount(0);
  },

  'i add and remove a recurring expense': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    // Stateful: a rule change reloads the finance, which must read it back.
    // Fixed mid-month present: next week stays inside the shown month.
    const now = new Date();
    const present = new Date(now.getFullYear(), now.getMonth(), 10, 12);
    await page.clock.setFixedTime(present);
    await mockState(page);
    await installBackend(
      page,
      { categories: [CATEGORY], expenses: [], limits: [], recurring: [] },
      present.toLocaleDateString('en-CA'),
    );
    await open(page, APP_ROUTER.finance());
    await getByE2e('finance:expense-new').click();
    await getByE2e('finance:add-option:expense').click();
    await getByE2e('expenses-management:kind-recurring').click();
    await getByE2e('expenses-management:recurring-name').fill('Siłownia');
    await getByE2e('expenses-management:recurring-cost').fill('99');
    // Starts next week: announced, not charged yet.
    const next = new Date(present);
    next.setDate(next.getDate() + 7);
    await getByE2e('expenses-management:recurring-date').fill(
      `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`,
    );
    await getByE2e('expenses-management:recurring-save').click();
    await page.waitForURL(`**${APP_ROUTER.finance()}**`);
    await getByE2ePrefix('finance:upcoming:')
      .filter({ hasText: 'Siłownia' })
      .click();
    await getByE2e('finance:recurring-delete').click();
    await getByE2e('ui:scope:all').check();
    await getByE2e('ui:scope-confirm').click();
    await expect(getByE2e('finance:main')).not.toContainText('Siłownia');
  },
  'a recurring expense counts in this month': async ({ page, getByE2e }) => {
    // Due today: the server turns it into an ordinary expense on read.
    await installBackend(page, {
      categories: [CATEGORY],
      expenses: [],
      limits: [],
      recurring: [
        {
          id: 'rec-2',
          name: 'Spotify',
          cost: 24.99,
          interval: 'monthly',
          startDate: new Date().toLocaleDateString('en-CA'),
          endDate: null,
          lastMaterializedDate: null,
          active: true,
          paymentMethod: 'card',
          categoryId: CATEGORY.id,
        },
      ],
    });
    await open(page, APP_ROUTER.finance());
    const today = new Date().toLocaleDateString('en-CA');
    await expect(getByE2e(`finance:expense:rec-2:${today}`)).toContainText(
      'Spotify',
    );
  },
  'the expenses list links to adding a recurring expense': async ({
    page,
    getByE2e,
  }) => {
    await mockState(page);
    await open(page, APP_ROUTER.finance());
    await getByE2e('finance:expense-new').click();
    await getByE2e('finance:add-option:expense').click();
    await getByE2e('expenses-management:kind-recurring').click();
    await expect(getByE2e('expenses-management:recurring-form')).toBeVisible();
  },

  'the monthly report of an empty month offers adding an expense': async ({
    page,
    getByE2e,
  }) => {
    await mockState(page);
    await open(page, APP_ROUTER.reports());
    await expect(getByE2e('reports:empty')).toBeVisible();
    await expect(getByE2e('reports:download-csv')).toBeDisabled();
  },

  'the monthly report downloads a csv': async ({ page, getByE2e }) => {
    await mockState(page, {
      expenses: [
        {
          id: 'reported',
          merchant: 'Sklep reported',
          date: `${yearMonth(new Date())}-01T12:00:00Z`,
          amount: 1234,
          categoryId: CATEGORY.id,
          paymentMethod: 'Karta',
          isBill: false,
          source: 'manual',
          items: [],
        },
      ],
    });
    await open(page, APP_ROUTER.reports());
    await expect(getByE2e('reports:total')).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      getByE2e('reports:download-csv').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
  },

  'i update my profile name': async ({ page, getByE2e }) => {
    await mockState(page);
    await open(page, APP_ROUTER.finance());
    await getByE2e('account-menu:trigger').filter({ visible: true }).click();
    await getByE2e('account-menu:edit').click();
    await getByE2e('settings:profile-name').fill('Anna Testowa');
    await expect(getByE2e('settings:profile-modal')).not.toContainText(
      'E-mail',
    );
    await getByE2e('settings:save-profile').click();
    await expect(getByE2e('settings:profile-modal')).toHaveCount(0);
    await expect(getByE2e('account-menu:name')).toHaveText('Anna Testowa');
  },

  'financial data exports as csv': async ({ page, getByE2e }) => {
    await mockState(page, {
      expenses: [
        {
          id: 'exported',
          merchant: 'Sklep exported',
          date: `${yearMonth(new Date())}-01T12:00:00Z`,
          amount: 1234,
          categoryId: CATEGORY.id,
          paymentMethod: 'Karta',
          isBill: false,
          source: 'manual',
          items: [],
        },
      ],
    });
    await open(page, APP_ROUTER.dataExport());
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      getByE2e('data-export:run').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
    await expect(getByE2e('data-export:done')).toBeVisible();
  },
} satisfies CommandRegistry<Ctx>;

test('onboarding leads an anonymous visitor to registration', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(['i reach sign-up from the landing']);
});

test('month selection changes the spending overview period', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i mock the finance totals'],
    ['the finance shows the current month totals'],
    ['the previous month shows a different total'],
  );
});

test('spending overview links to the limits section', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i mock the finance totals'],
    ['the finance links to limits'],
  );
});

test('an uploaded receipt fills the expense form and can be saved', async ({
  e2e,
}) => {
  await interpreter(
    commands,
    e2e,
  )(['i add an expense from an uploaded receipt']);
});

test('a scanned receipt fills every field and product of the form', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(['i scan a receipt with several products']);
});

test('a suggested category can be added from the category list', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(['i add a suggested category']);
});

test('an expense can be added manually with products', async ({ e2e }) => {
  await interpreter(
    commands,
    e2e,
  )(['i add an expense manually with a product']);
});

test('the expense form starts at now and requires date and time', async ({
  e2e,
}) => {
  await interpreter(
    commands,
    e2e,
  )(['the expense form starts at the current date and time and requires it']);
});

test('products from different categories leave the expense without one', async ({
  e2e,
}) => {
  await interpreter(
    commands,
    e2e,
  )(['i add an expense with products from different categories']);
});

test('a recurring expense can be added from the type tab', async ({ e2e }) => {
  await interpreter(commands, e2e)(['i add a recurring expense']);
});

test('an expense cannot be saved before any category exists', async ({
  e2e,
}) => {
  await interpreter(
    commands,
    e2e,
  )(['i cannot save an expense before any category exists']);
});

test('expenses can be filtered by category', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i mock the expenses list'],
    ['expenses can be filtered by category'],
  );
});

test('an expense is edited on its own page and then removed', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i mock the expenses list'],
    ['i open an expense on its edit page'],
    ['i add a product and save the expense'],
    ['the saved product shows in the expense popup'],
    ['i delete the updated expense'],
  );
});

test('the finance exposes the month summary', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i mock the finance totals'],
    ['the finance shows the month summary'],
  );
});

test('a category spending limit with an 80% alert can be created', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(['i create an 80 percent category limit']);
});

test('a category limit can be raised and then removed', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i open a finance with a category limit'],
    ['i raise the category limit'],
    ['i remove the category limit'],
  );
});

test('a new category appears in the category list', async ({ e2e }) => {
  await interpreter(commands, e2e)(['a new category appears in the list']);
});

test('a category can be edited and deleted on its own page', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i edit a category on its own page'],
    ['i delete a category on its own page'],
  );
});

test('recurring expenses can be added and removed', async ({ e2e }) => {
  await interpreter(commands, e2e)(['i add and remove a recurring expense']);
});

test('a recurring expense due today is charged as an expense', async ({
  e2e,
}) => {
  await interpreter(
    commands,
    e2e,
  )(['a recurring expense counts in this month']);
});

test('the expenses list leads to the recurring expense form', async ({
  e2e,
}) => {
  await interpreter(
    commands,
    e2e,
  )(['the expenses list links to adding a recurring expense']);
});

test('an empty monthly report offers adding an expense', async ({ e2e }) => {
  await interpreter(
    commands,
    e2e,
  )(['the monthly report of an empty month offers adding an expense']);
});

test('the monthly report is downloadable', async ({ e2e }) => {
  await interpreter(commands, e2e)(['the monthly report downloads a csv']);
});

test('profile information can be managed from settings', async ({ e2e }) => {
  await interpreter(commands, e2e)(['i update my profile name']);
});

test('financial data can be exported as CSV', async ({ e2e }) => {
  await interpreter(commands, e2e)(['financial data exports as csv']);
});
