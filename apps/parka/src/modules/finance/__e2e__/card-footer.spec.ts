import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { footerLeaksOutOfCard } from '@/__e2e__/card-corners';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { installBackend, type Seed } from './fake-backend';

const month = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const FOOD = { id: 'cat-1', name: 'Spożywcze', icon: 'cart', color: '#0f7a4f' };

/** Eight expenses: more than the tile shows, so it gets the "show all" footer. */
const SEED: Seed = {
  categories: [FOOD],
  expenses: Array.from({ length: 8 }, (_, i) => ({
    id: `e-${i}`,
    merchant: `Sklep e-${i}`,
    date: `${month()}-0${i + 1}T10:00:00.000Z`,
    amount: 10 + i,
    categoryId: FOOD.id,
    paymentMethod: 'card',
    isBill: false,
    source: 'manual' as const,
    items: [],
  })),
  limits: [],
  recurring: [],
};

const commands = {
  'i open the finance on a phone': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, SEED);
    await page.goto(APP_ROUTER.finance());
    await page.waitForLoadState('networkidle');
  },

  'the expenses footer stays inside the card corners': async ({ getByE2e }) => {
    const toggle = getByE2e('finance:expenses-toggle');
    await expect(toggle).toBeVisible();
    expect(await footerLeaksOutOfCard(toggle)).toBe(false);
  },
} satisfies CommandRegistry<Ctx>;

test.use({ viewport: { width: 390, height: 844 } });

test('The expenses tile keeps its footer inside the card', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i open the finance on a phone'],
    ['the expenses footer stays inside the card corners'],
  );
});
