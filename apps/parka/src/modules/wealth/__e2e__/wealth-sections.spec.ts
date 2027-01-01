import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import {
  DEMO_SEED,
  DEMO_TODAY,
} from '@/modules/finance/__e2e__/wealth-demo-seed';

const open = async ({ page }: Ctx, width: number, fails = false) => {
  await page.setViewportSize({ width, height: 800 });
  await page.clock.setFixedTime(new Date(`${DEMO_TODAY}T10:00:00`));
  await signInAsTestUser(page);
  await installBackend(page, { ...DEMO_SEED, wealthFails: fails }, DEMO_TODAY);
  await page.goto(`${APP_ROUTER.finance()}?section=investments`);
  await page.waitForLoadState('networkidle');
};

const commands = {
  'i open the portfolio on a phone': (ctx) => open(ctx, 320),
  'i open the portfolio on a desktop': (ctx) => open(ctx, 1280),
  'i open the portfolio while the server fails': (ctx) => open(ctx, 1280, true),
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
  'the new position is listed and counted in the portfolio': async ({
    page,
    getByE2e,
  }) => {
    await expect(getByE2e('wealth:positions')).toContainText(
      'Obligacje 4-letnie',
    );
    await expect(getByE2e('wealth:portfolio-value')).toHaveText('55 956,00 zł');
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBe(0);
  },
  'the position shows the new worth and its gain': async ({ getByE2e }) => {
    await expect(getByE2e('wealth:detail-value')).toHaveText('20 150,00 zł');
    await expect(getByE2e('wealth:investment-detail')).toContainText(
      '+2150,00 zł',
    );
  },
  'an error with a retry is shown': async ({ getByE2e }) => {
    await expect(getByE2e('wealth:error')).toContainText('WEALTH_LOAD_FAILED');
    await expect(getByE2e('ui:error-retry')).toBeVisible();
  },
} satisfies CommandRegistry<Ctx>;

test.describe('finance portfolio', () => {
  test('a phone adds an investment from the add button', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the portfolio on a phone'],
      ['i add an investment from the add button'],
      ['the new position is listed and counted in the portfolio'],
    );
  });

  test('a valuation updates the position at once', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the portfolio on a desktop'],
      ['i revalue the world etf to 20150'],
      ['the position shows the new worth and its gain'],
    );
  });

  test('a failed read offers a retry', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the portfolio while the server fails'],
      ['an error with a retry is shown'],
    );
  });
});
