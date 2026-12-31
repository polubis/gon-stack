import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

/** Gap from the bottom of the page scroll area down to the top of the button. */
const clearance = (page: Page, fab: string): Promise<number> =>
  page.evaluate((id) => {
    const scroll =
      document.getElementById('fab-layer')!.previousElementSibling!;
    const button = document.querySelector(`[data-e2e="${id}"]`)!;
    return Math.round(
      button.getBoundingClientRect().top -
        scroll.getBoundingClientRect().bottom,
    );
  }, fab);

const open = async ({ page }: Ctx, path: string) => {
  await signInAsTestUser(page);
  await installBackend(page, {
    categories: [],
    expenses: [],
    limits: [],
    recurring: [],
  });
  await page.goto(path);
};

const expectClear = async ({ page }: Ctx, fab: string) => {
  await expect(page.locator(`[data-e2e="${fab}"]`)).toBeVisible();
  await expect.poll(() => clearance(page, fab)).toBeGreaterThanOrEqual(0);
};

const commands = {
  'i open the finance': (ctx) => open(ctx, APP_ROUTER.finance()),
  'i open the tasks': (ctx) => open(ctx, APP_ROUTER.time()),
  'i open the knowledge': (ctx) => open(ctx, APP_ROUTER.knowledge()),
  'no finance content lies under the add button': (ctx) =>
    expectClear(ctx, 'finance:expense-fab'),
  'no task content lies under the add button': (ctx) =>
    expectClear(ctx, 'time:add-fab'),
  'no knowledge content lies under the add button': (ctx) =>
    expectClear(ctx, 'knowledge:add-fab'),
} satisfies CommandRegistry<Ctx>;

for (const width of [320, 375]) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height: 640 } });

    test('the finance add button covers nothing', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i open the finance'],
        ['no finance content lies under the add button'],
      );
    });

    test('the tasks add button covers nothing', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i open the tasks'],
        ['no task content lies under the add button'],
      );
    });

    test('the knowledge add button covers nothing', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i open the knowledge'],
        ['no knowledge content lies under the add button'],
      );
    });
  });
}
