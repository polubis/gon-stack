import { expect, type Locator } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { installBackend, type Seed } from './fake-backend';

const FOOD = { id: 'cat-1', name: 'Spożywcze', icon: 'cart', color: '#0f7a4f' };

const NOW = new Date(new Date().getFullYear(), new Date().getMonth(), 15, 12);
const MONTH = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, '0')}`;

/** One a day, newest first: the card clips inside the row of day 4. */
const SEED: Seed = {
  categories: [FOOD],
  expenses: Array.from({ length: 8 }, (_, i) => ({
    id: `e-${i + 1}`,
    merchant: `Sklep ${i + 1}`,
    date: `${MONTH}-0${i + 1}T10:00:00.000Z`,
    amount: 10 + i,
    categoryId: FOOD.id,
    paymentMethod: 'Karta',
    isBill: false,
    source: 'manual' as const,
    items: [],
  })),
  limits: [],
  recurring: [],
};

/** How far the list box moved its content, and the footer off its bottom. */
const shift = (toggle: Locator) =>
  toggle.evaluate((button) => {
    const footer = button.parentElement!;
    const box = footer.parentElement!;
    return {
      list: box.scrollTop,
      footer: Math.round(
        box.getBoundingClientRect().bottom -
          footer.getBoundingClientRect().bottom,
      ),
    };
  });

/** The list item around the row button: the part that is revealed and flashed. */
const rowOf = (button: Locator) => button.locator('xpath=ancestor::li[1]');

const commands = {
  'i open the finance': async ({ page }) => {
    await signInAsTestUser(page);
    await page.clock.setSystemTime(NOW);
    await installBackend(page, SEED);
    await page.goto(APP_ROUTER.finance());
    await page.waitForLoadState('networkidle');
  },
  'i add an expense that lands at the clipped edge of the card': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await getByE2e('finance:expense-fab').click();
    await getByE2e('finance:add-option:expense').click();
    await getByE2e('expense-form:merchant').fill('Piekarnia');
    await getByE2e('expense-form:amount').fill('99');
    await page.getByLabel('Data').fill(`${MONTH}-04T13:00`);
    await getByE2e('expense-form:category').click();
    await getByE2ePrefix('ui:option:').filter({ hasText: FOOD.name }).click();
    await getByE2e('expense-form:save').click();
  },
  'i move the newest expense to the clipped edge of the card': async ({
    page,
    getByE2e,
  }) => {
    await getByE2e('finance:expense:e-8').click();
    await getByE2e('finance:edit').click();
    await page.getByLabel('Data').fill(`${MONTH}-03T13:00`);
    await getByE2e('expense-form:save').click();
  },
  'the added expense flashes on screen': async ({ getByE2ePrefix }) => {
    const row = rowOf(
      getByE2ePrefix('finance:expense:').filter({ hasText: 'Piekarnia' }),
    );
    await expect(row).toHaveAttribute('data-flash');
    await expect(row).toBeInViewport();
  },
  'the changed expense flashes on screen': async ({ getByE2e }) => {
    const row = rowOf(getByE2e('finance:expense:e-8'));
    await expect(row).toHaveAttribute('data-flash');
    await expect(row).toBeInViewport();
  },
  'the list and its footer stayed in place': async ({ getByE2e }) => {
    expect(await shift(getByE2e('finance:expenses-toggle'))).toEqual({
      list: 0,
      footer: 0,
    });
  },
  'i tab to a row hidden below the fold': async ({ page, getByE2e }) => {
    await getByE2e('finance:expense:e-4').focus();
    // Past the menu of the row, onto the last row of the card.
    for (let i = 0; i < 2; i++) await page.keyboard.press('Tab');
    await expect(getByE2e('finance:expense:e-3')).toBeFocused();
  },
  'the focused row is shown inside the card': async ({ getByE2e }) => {
    const toggle = getByE2e('finance:expenses-toggle');
    await expect
      .poll(async () => (await shift(toggle)).list)
      .toBeGreaterThan(0);
  },
  'leaving the card puts the list back': async ({ getByE2e }) => {
    const toggle = getByE2e('finance:expenses-toggle');
    await toggle.focus();
    await getByE2e('finance:expense-fab').focus();
    await expect.poll(() => shift(toggle)).toEqual({ list: 0, footer: 0 });
  },
} satisfies CommandRegistry<Ctx>;

test.use({
  viewport: { width: 390, height: 844 },
  // Rows are scrolled to only with motion on.
  contextOptions: { reducedMotion: 'no-preference' },
});

test.describe('a saved expense at the fold of the card', () => {
  test('adding keeps the footer at the bottom', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i add an expense that lands at the clipped edge of the card'],
      ['the added expense flashes on screen'],
      ['the list and its footer stayed in place'],
    );
  });

  test('editing keeps the footer at the bottom', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i move the newest expense to the clipped edge of the card'],
      ['the changed expense flashes on screen'],
      ['the list and its footer stayed in place'],
    );
  });

  test('the keyboard still reveals a clipped row', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i tab to a row hidden below the fold'],
      ['the focused row is shown inside the card'],
      ['leaving the card puts the list back'],
    );
  });
});
