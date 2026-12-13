import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { addDays } from '@/shared/period/period';
import { installBackend, type Seed } from './fake-backend';

const FOOD = { id: 'cat-1', name: 'Spożywcze', icon: 'cart', color: '#0f7a4f' };

/** Fixed mid-month present: the next five days never cross the month edge the panel stops at. */
const NOW = new Date(new Date().getFullYear(), new Date().getMonth(), 10, 12);
const TODAY = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, '0')}-10`;

/** Five rules in the next five days, so only the first three fit the box. */
const SEED: Seed = {
  categories: [FOOD],
  expenses: [],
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

const commands = {
  'i open the finance': ({ page }) => open(page, APP_ROUTER.finance()),
  'the box keeps the height of three rows with all five payments in it':
    async ({ getByE2e, getByE2ePrefix }) => {
      const box = getByE2e('finance:upcoming-box');
      await box.scrollIntoViewIfNeeded();
      await expect(getByE2ePrefix('finance:upcoming:', box)).toHaveCount(5);
      await expect(box).toHaveCSS('height', '170px');
    },
  'i scroll to the last payment': async ({ getByE2ePrefix }) => {
    await getByE2ePrefix('finance:upcoming:').last().scrollIntoViewIfNeeded();
  },
  'the farthest payment is in view': async ({ getByE2ePrefix }) => {
    await expect(getByE2ePrefix('finance:upcoming:').last()).toContainText(
      'Abonament 4',
    );
    await expect(getByE2ePrefix('finance:upcoming:').last()).toBeInViewport();
  },
} satisfies CommandRegistry<Ctx>;

test.describe('upcoming payments', () => {
  test('a fixed box scrolls through every payment', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['the box keeps the height of three rows with all five payments in it'],
      ['i scroll to the last payment'],
      ['the farthest payment is in view'],
    );
  });
});
