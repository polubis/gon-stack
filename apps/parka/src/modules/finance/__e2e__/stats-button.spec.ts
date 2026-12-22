import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { todayDay } from '@/shared/period/period';
import { installBackend } from './fake-backend';

/** Every supported breakpoint width. */
const WIDTHS = [320, 480, 640, 768, 1024, 1280, 1440, 1920];

const commands = {
  'i open the finance': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [
        { id: 'cat-1', name: 'Spożywcze', icon: 'cart', color: '#0f7a4f' },
      ],
      expenses: [
        {
          id: 'e-1',
          merchant: 'Sklep',
          date: `${todayDay()}T12:00:00Z`,
          amount: 42,
          categoryId: 'cat-1',
          paymentMethod: 'card',
          isBill: false,
          source: 'manual',
          items: [],
        },
      ],
      limits: [{ id: 'l-0', scope: 'total', amount: 1000, alertAt: 80 }],
      recurring: [],
    });
    await page.goto(APP_ROUTER.finance());
    await page.waitForLoadState('networkidle');
  },
  'the view holds only the summary and the expenses': async ({ getByE2e }) => {
    await expect(getByE2e('finance:total')).toBeVisible();
    await expect(getByE2e('finance:expenses')).toBeVisible();
    await expect(getByE2e('finance:limits')).toHaveCount(0);
    await expect(getByE2e('finance:categories-manage')).toHaveCount(0);
  },
  'i press the statistics button': async ({ getByE2e }) => {
    await getByE2e('ui:stats-open').click();
  },
  'the statistics show limits and categories': async ({ getByE2e }) => {
    await expect(getByE2e('finance:limits')).toBeVisible();
    await expect(getByE2e('finance:categories-manage')).toBeVisible();
  },
  'the statistics fit every supported width': async ({ page, getByE2e }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      await expect(getByE2e('finance:stats-dialog')).toBeInViewport();
      const overflow = await getByE2e('finance:stats-dialog').evaluate(
        (dialog) => dialog.scrollWidth - dialog.clientWidth,
      );
      expect(overflow, `dialog overflows at ${width}px`).toBeLessThanOrEqual(0);
    }
  },
  'i reload the page': async ({ page }) => {
    await page.reload();
    await page.waitForLoadState('networkidle');
  },
  'i close it': async ({ getByE2e }) => {
    await getByE2e('finance:stats-close').click();
  },
  'the popup is gone': async ({ getByE2e }) => {
    await expect(getByE2e('finance:stats-dialog')).toBeHidden();
  },
} satisfies CommandRegistry<Ctx>;

test.describe('finance statistics popup', () => {
  test('holds the statistics off the view until asked', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['the view holds only the summary and the expenses'],
      ['i press the statistics button'],
      ['the statistics show limits and categories'],
      ['i reload the page'],
      ['the statistics show limits and categories'],
      ['the statistics fit every supported width'],
      ['i close it'],
      ['the popup is gone'],
    );
  });
});
