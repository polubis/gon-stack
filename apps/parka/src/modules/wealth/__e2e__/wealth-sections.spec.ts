import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import {
  installBackend,
  type Seed,
} from '@/modules/finance/__e2e__/fake-backend';

const TODAY = '2026-12-15';
const SEED: Seed = {
  categories: [],
  expenses: [],
  limits: [],
  recurring: [],
};
const WIDTHS = [320, 480, 640, 768, 1024, 1280, 1440, 1920];
const TABS = ['expenses', 'income', 'investments'] as const;

const open = async ({ page }: Ctx, width: number, query: string) => {
  await page.setViewportSize({ width, height: 800 });
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00`));
  await signInAsTestUser(page);
  await installBackend(page, SEED, TODAY);
  await page.goto(`${APP_ROUTER.finance()}?${query}`);
};

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

const commands = {
  'i open the portfolio on a phone': (ctx) =>
    open(ctx, 320, 'section=investments'),
  'i open the income on a phone': (ctx) => open(ctx, 320, 'section=income'),
  'i open the portfolio on a desktop': (ctx) =>
    open(ctx, 1280, 'section=investments'),
  'i open the portfolio while the first read fails': (ctx) =>
    open(ctx, 1280, 'section=investments&wealth-fail=load'),
  'i open the income while deleting fails': (ctx) =>
    open(ctx, 480, 'section=income&wealth-fail=delete'),
  'i add an investment from the add button': async ({ getByE2e }) => {
    await getByE2e('finance:expense-fab').click();
    await getByE2e('finance:add-option:investment').click();
    await getByE2e('wealth:investment-name').fill('Obligacje 4-letnie');
    await getByE2e('wealth:investment-kind').click();
    await getByE2e('ui:option:bonds').click();
    await getByE2e('wealth:investment-paid-in').fill('3000');
    await getByE2e('wealth:investment-save').click();
  },
  'i revalue the world etf to 20150': async ({ getByE2e }) => {
    await getByE2e('wealth:position:inv-etf').click();
    await getByE2e('wealth:detail-revalue').click();
    await getByE2e('wealth:operation-amount').fill('20150');
    await getByE2e('wealth:operation-save').click();
  },
  'i delete the bike sale': async ({ page, getByE2e }) => {
    await page
      .getByRole('button', { name: /^Edytuj przychód: Sprzedaż roweru/ })
      .click();
    await getByE2e('wealth:delete').click();
    await getByE2e('wealth:delete-confirm').click();
  },
  'i retry from the error': async ({ getByE2e }) => {
    await getByE2e('ui:error-retry').click();
  },
  'i retry from the toast': async ({ getByE2e }) => {
    await getByE2e('ui:toast-retry').click();
  },
  'the new position is listed without a horizontal scroll': async ({
    page,
    getByE2e,
  }) => {
    await expect(getByE2e('wealth:investment-dialog')).toBeHidden();
    await expect(getByE2e('wealth:positions')).toContainText(
      'Obligacje 4-letnie',
    );
    expect(await overflow(page)).toBe(0);
  },
  'the position shows the new worth': async ({ getByE2e }) => {
    await expect(getByE2e('wealth:operation-dialog')).toBeHidden();
    await expect(getByE2e('wealth:detail-value')).toHaveText('20 150,00 zł');
  },
  'an error with a retry is shown': async ({ getByE2e }) => {
    await expect(getByE2e('wealth:error')).toContainText('WEALTH_LOAD_FAILED');
  },
  'the portfolio is shown': async ({ getByE2e }) => {
    await expect(getByE2e('wealth:portfolio-value')).toBeVisible();
  },
  'the sale is back and the failure is told': async ({ page, getByE2e }) => {
    await expect(getByE2e('wealth:toast')).toContainText(
      'INCOME_DELETE_FAILED',
    );
    await expect(getByE2e('wealth:income-list')).toContainText(
      'Sprzedaż roweru',
    );
    expect(await overflow(page)).toBe(0);
  },
  'the sale is gone': async ({ getByE2e }) => {
    await expect(getByE2e('wealth:income-list')).not.toContainText(
      'Sprzedaż roweru',
    );
  },
} satisfies CommandRegistry<Ctx>;

test.describe('finance wealth tabs', () => {
  test('a phone adds an investment from the add button', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the portfolio on a phone'],
      ['i add an investment from the add button'],
      ['the new position is listed without a horizontal scroll'],
    );
  });

  test('a valuation updates the position', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the portfolio on a desktop'],
      ['i revalue the world etf to 20150'],
      ['the position shows the new worth'],
    );
  });

  test('a failed first read offers a retry', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the portfolio while the first read fails'],
      ['an error with a retry is shown'],
      ['i retry from the error'],
      ['the portfolio is shown'],
    );
  });

  test('a refused delete rolls back and can be retried', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the income while deleting fails'],
      ['i delete the bike sale'],
      ['the sale is back and the failure is told'],
      ['i retry from the toast'],
      ['the sale is gone'],
    );
  });

  for (const colorScheme of ['light', 'dark'] as const)
    test(`no tab scrolls sideways at any width, ${colorScheme}`, async ({
      page,
      e2e,
    }) => {
      await page.addInitScript((mode) => {
        localStorage.setItem('parka:theme', mode);
      }, colorScheme);
      await open(e2e, WIDTHS[0]!, 'wealth-delay=0');
      for (const section of TABS) {
        await e2e.getByE2e(`finance:section:${section}`).click();
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 800 });
          await expect(
            e2e.getByE2e(`finance:section:${section}`),
          ).toBeVisible();
          expect(await overflow(page), `${section} at ${width}`).toBe(0);
        }
      }
      await expect(page.locator('html[data-theme="dark"]')).toHaveCount(
        colorScheme === 'dark' ? 1 : 0,
      );
    });
});
