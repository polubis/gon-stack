import { expect, type Locator, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { addDays } from '@/shared/period/period';
import { installBackend, type Seed } from './fake-backend';
import { stepPeriod } from './period-filters';

const FOOD = { id: 'cat-1', name: 'Spożywcze', icon: 'cart', color: '#0f7a4f' };

/** Fixed mid-month present: the next five days never cross the month edge the panel stops at. */
const NOW = new Date(new Date().getFullYear(), new Date().getMonth(), 10, 12);
const TODAY = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, '0')}-10`;

/** Five rules in the next five days: the card takes only the two nearest. */
const SEED: Seed = {
  categories: [FOOD],
  expenses: Array.from({ length: 6 }, (_, i) => ({
    id: `e-${i}`,
    merchant: `Sklep ${i}`,
    date: `${addDays(TODAY, -i)}T10:00:00.000Z`,
    amount: 20 + i,
    categoryId: FOOD.id,
    paymentMethod: 'Karta',
    isBill: false,
    source: 'manual' as const,
    items: [],
  })),
  limits: [],
  recurring: Array.from({ length: 5 }, (_, i) => ({
    id: `r-${i}`,
    name: `Abonament ${i}`,
    cost: 10 + i,
    interval: 'yearly' as const,
    startDate: addDays(TODAY, 1 + i),
    endDate: null,
    lastMaterializedDate: null,
    active: true,
    paymentMethod: 'Karta',
    categoryId: FOOD.id,
    items: [],
  })),
};

const open = async (page: Page, path: string): Promise<void> => {
  await signInAsTestUser(page);
  await page.clock.setFixedTime(NOW);
  await installBackend(page, SEED, TODAY);
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(200);
};

const cardHeight = async (card: Locator): Promise<number> =>
  Math.round((await card.boundingBox())!.height);

let presentHeight = 0;

const commands = {
  'i open the finance': ({ page }) => open(page, APP_ROUTER.finance()),
  'i open the finance linked to the full list': ({ page }) =>
    open(page, '/app/?modal=expenses'),
  'i show all expenses': async ({ getByE2e }) => {
    await getByE2e('finance:expenses-toggle').click();
    await expect(getByE2e('finance:expenses-dialog')).toBeVisible();
  },
  'the card mixes in only the two nearest': async ({
    getByE2e,
    getByE2ePrefix,
  }) => {
    const card = getByE2e('finance:expenses').filter({ visible: true }).first();
    await expect(getByE2ePrefix('finance:upcoming:', card)).toHaveCount(2);
    await expect(getByE2ePrefix('finance:upcoming:', card)).toContainText([
      'Abonament 1',
      'Abonament 0',
    ]);
  },
  'the full list holds all five payments and the expenses': async ({
    getByE2e,
    getByE2ePrefix,
  }) => {
    const dialog = getByE2e('finance:expenses-dialog');
    await expect(getByE2ePrefix('finance:upcoming:', dialog)).toHaveCount(5);
    await expect(getByE2ePrefix('finance:expense:', dialog)).toHaveCount(6);
  },
  'i note how tall the expenses card is': async ({ getByE2e }) => {
    presentHeight = await cardHeight(
      getByE2e('finance:expenses').filter({ visible: true }).first(),
    );
  },
  'i go to the previous period': async ({ getByE2e }) => {
    await stepPeriod(getByE2e, 'prev');
    await expect(getByE2e('finance:expenses-empty').first()).toBeVisible();
  },
  'the expenses card is as tall as before': async ({ getByE2e }) => {
    await expect
      .poll(() =>
        cardHeight(
          getByE2e('finance:expenses').filter({ visible: true }).first(),
        ),
      )
      .toBe(presentHeight);
  },
  'i open the finance on a narrow phone': async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await open(page, APP_ROUTER.finance());
  },
  'no row reaches past the expenses card': async ({ getByE2e }) => {
    const card = getByE2e('finance:expenses').filter({ visible: true }).first();
    const overflow = await card
      .getByRole('list')
      .evaluate((list) => list.scrollWidth - list.parentElement!.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('upcoming payments in the expense list', () => {
  test('the card takes the nearest and the full list has all', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['the card mixes in only the two nearest'],
      ['i show all expenses'],
      ['the full list holds all five payments and the expenses'],
    );
  });

  test('a link restores the full list', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance linked to the full list'],
      ['the full list holds all five payments and the expenses'],
    );
  });

  test('a period without upcoming payments keeps the card height', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i note how tall the expenses card is'],
      ['i go to the previous period'],
      ['the expenses card is as tall as before'],
    );
  });

  test('rows of both kinds fit a narrow phone', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance on a narrow phone'],
      ['no row reaches past the expenses card'],
    );
  });
});
