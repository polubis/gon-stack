import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { todayDay } from '@/shared/period/period';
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

const SEED: Seed = {
  categories: [
    { id: 'cat-food', name: 'Jedzenie', icon: 'cart', color: '#0f7a4f' },
    { id: 'cat-fuel', name: 'Paliwo', icon: 'car', color: '#2563eb' },
  ],
  expenses: [
    expenseOf('e-1', 'Biedronka', 'cat-food', 'Karta'),
    expenseOf('e-2', 'Orlen', 'cat-fuel', 'Gotówka'),
  ],
  limits: [],
  recurring: [],
};

const open = async (page: Page): Promise<void> => {
  await signInAsTestUser(page);
  await installBackend(page, SEED);
  await page.goto(APP_ROUTER.dashboard());
  await page.waitForLoadState('networkidle');
};

const commands = {
  'i open the dashboard': ({ page }) => open(page),
  'i open the filters panel': async ({ getByE2e }) => {
    await getByE2e('dashboard:filters-open').click();
    await expect(getByE2e('dashboard:filters-drawer')).toBeVisible();
  },
  'i pick the fuel category': async ({ getByE2e }) => {
    await getByE2e('dashboard:filters-drawer')
      .getByRole('button', { name: 'Paliwo' })
      .click();
  },
  'i close the filters panel': async ({ getByE2e }) => {
    await getByE2e('dashboard:filters-apply').click();
    await expect(getByE2e('dashboard:filters-drawer')).toBeHidden();
  },
  'only the fuel expense is listed': async ({ getByE2e }) => {
    const list = getByE2e('dashboard:expenses');
    await expect(list).toContainText('Orlen');
    await expect(list).not.toContainText('Biedronka');
  },
  'the filters button counts one active filter': async ({ getByE2e }) => {
    await expect(getByE2e('dashboard:filters-open')).toHaveAccessibleName(
      'Filtry, aktywne: 1',
    );
  },
} satisfies CommandRegistry<Ctx>;

test.describe('finance filters', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('a category picked in the panel narrows the expenses', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the dashboard'],
      ['i open the filters panel'],
      ['i pick the fuel category'],
      ['i close the filters panel'],
      ['only the fuel expense is listed'],
      ['the filters button counts one active filter'],
    );
  });
});
