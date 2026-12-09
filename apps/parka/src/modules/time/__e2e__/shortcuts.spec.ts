import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * Time and knowledge keyboard shortcuts against the real backend: N opens
 * the new task / topic form, C the recurring task form, same keys as finance.
 */

const EMAIL = `e2e-shortcuts-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';

const commands = {
  'i register an account': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, PASSWORD);
    await ctx.page.waitForLoadState('networkidle');
  },
  'i open the time': async ({ page, getByE2e }) => {
    await page.goto(APP_ROUTER.time({ date: '2026-10-20' }));
    await page.waitForLoadState('networkidle');
    await expect(getByE2e('time:add-trigger')).toBeVisible();
  },
  'i open the knowledge': async ({ page, getByE2e }) => {
    await page.goto(APP_ROUTER.knowledge());
    await page.waitForLoadState('networkidle');
    await expect(getByE2e('knowledge:main')).toBeVisible();
  },
  'i press N': async ({ page }) => {
    await page.keyboard.press('n');
  },
  'i press C': async ({ page }) => {
    await page.keyboard.press('c');
  },
  'the new task form opens': async ({ getByE2e }) => {
    await expect(getByE2e('time:task-name')).toBeVisible();
  },
  'the recurring task form opens': async ({ getByE2e }) => {
    await expect(getByE2e('time:recurring-toggle')).toBeChecked();
  },
  'the new topic form opens': async ({ getByE2e }) => {
    await expect(getByE2e('knowledge:topic-dialog')).toBeVisible();
  },
} satisfies CommandRegistry<Ctx>;

test.describe('on a desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('N and C open task forms, N opens a topic form', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i register an account'],
      ['i open the time'],
      ['i press N'],
      ['the new task form opens'],
    );
    await e2e.page.keyboard.press('Escape');
    await interpreter(commands, e2e)(
      ['i open the time'],
      ['i press C'],
      ['the recurring task form opens'],
      ['i open the knowledge'],
      ['i press N'],
      ['the new topic form opens'],
    );
  });
});
