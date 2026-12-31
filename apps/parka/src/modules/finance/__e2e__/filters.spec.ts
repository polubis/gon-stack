import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { currentPeriod, shiftPeriod, todayDay } from '@/shared/period/period';
import { installBackend, type Seed } from './fake-backend';

const expenseOf = (
  id: string,
  merchant: string,
  categoryId: string,
  paymentMethod: string,
) => ({
  id,
  merchant,
  date: `${todayDay()}T10:00:00.000Z`,
  amount: 20,
  categoryId,
  paymentMethod,
  isBill: false,
  source: 'manual' as const,
  items: [],
});

/** A day of the month before the present one. */
const lastMonthDay = (): string =>
  shiftPeriod(currentPeriod('month', todayDay()), -1).from;

const SEED: Seed = {
  categories: [
    { id: 'cat-food', name: 'Jedzenie', icon: 'cart', color: '#0f7a4f' },
    { id: 'cat-fuel', name: 'Paliwo', icon: 'car', color: '#2563eb' },
  ],
  expenses: [
    expenseOf('e-1', 'Biedronka', 'cat-food', 'Karta'),
    expenseOf('e-2', 'Orlen', 'cat-fuel', 'Gotówka'),
    {
      ...expenseOf('e-3', 'Stary rachunek', 'cat-food', 'Karta'),
      date: `${lastMonthDay()}T10:00:00.000Z`,
    },
  ],
  limits: [],
  recurring: [],
};

const open = async (page: Page): Promise<void> => {
  await signInAsTestUser(page);
  await installBackend(page, SEED);
  await page.goto(APP_ROUTER.finance());
  await page.waitForLoadState('networkidle');
};

const commands = {
  'i open the finance': ({ page }) => open(page),
  'i open the filters panel': async ({ getByE2e }) => {
    await getByE2e('finance:filters-open').click();
    await expect(getByE2e('finance:filters-drawer')).toBeVisible();
  },
  'i pick the fuel category': async ({ getByE2e }) => {
    await getByE2e('finance:filters-drawer')
      .getByRole('button', { name: 'Paliwo' })
      .click();
  },
  'the panel period is the shown month and counts its expenses': async ({
    getByE2e,
  }) => {
    const panel = getByE2e('finance:filters-drawer');
    await expect(
      panel.getByRole('button', { name: /^Wybierz miesiąc: / }),
    ).toBeVisible();
    await expect(getByE2e('finance:filters-apply')).toHaveText(
      'Pokaż wydatki: 2',
    );
  },
  'i step the panel period back': async ({ getByE2e }) => {
    await getByE2e('finance:filters-drawer')
      .getByRole('button', { name: 'Poprzedni okres' })
      .click();
  },
  'the panel counts the previous month': async ({ getByE2e }) => {
    await expect(getByE2e('finance:filters-apply')).toHaveText(
      'Pokaż wydatki: 1',
    );
  },
  'i open the finance with a phrase that matches nothing': async (ctx) => {
    await open(ctx.page);
    await ctx.page.goto(`${APP_ROUTER.finance()}?q=zzzqqq`);
  },
  'the category and chart cards name the phrase': async ({ getByE2e }) => {
    for (const id of [
      'finance:categories-empty',
      'finance:chart-empty',
    ] as const)
      await expect(getByE2e(id).first()).toContainText('„zzzqqq”');
  },
  'i close the filters panel': async ({ getByE2e }) => {
    await getByE2e('finance:filters-apply').click();
    await expect(getByE2e('finance:filters-drawer')).toBeHidden();
  },
  'only the fuel expense is listed': async ({ getByE2e }) => {
    const list = getByE2e('finance:expenses');
    await expect(list).toContainText('Orlen');
    await expect(list).not.toContainText('Biedronka');
  },
  'the filters button counts one active filter': async ({ getByE2e }) => {
    await expect(getByE2e('finance:filters-open')).toHaveAccessibleName(
      'Filtry 1 (aktywne)',
    );
  },
} satisfies CommandRegistry<Ctx>;

test.describe('finance filters', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('a category picked in the panel narrows the expenses', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i open the filters panel'],
      ['i pick the fuel category'],
      ['i close the filters panel'],
      ['only the fuel expense is listed'],
      ['the filters button counts one active filter'],
    );
  });

  test('the panel period is the shown one and its counter follows it', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i open the filters panel'],
      ['the panel period is the shown month and counts its expenses'],
      ['i step the panel period back'],
      ['the panel counts the previous month'],
    );
  });

  test('a phrase without matches is named on every empty card', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance with a phrase that matches nothing'],
      ['the category and chart cards name the phrase'],
    );
  });
});
