import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { installBackend } from './fake-backend';

const commands = {
  'i open the finance on a screen {width} wide': async (
    { page, getByE2e },
    width: number,
  ) => {
    await page.setViewportSize({ width, height: 900 });
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.finance());
    await getByE2e('finance:main').waitFor();
  },
  'the navigation holds the only account button': async ({
    page,
    getByE2e,
  }) => {
    await expect(
      getByE2e('account-menu:trigger').filter({ visible: true }),
    ).toHaveCount(1);
    await expect(page.getByRole('button', { name: /^Konto/ })).toHaveCount(1);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('account button on finance', () => {
  for (const width of [320, 768, 1024, 1920]) {
    test(`comes only from the navigation at ${width}px`, async ({ e2e }) => {
      const run = interpreter(commands, e2e);
      await run(['i open the finance on a screen {width} wide', width]);
      await run(['the navigation holds the only account button']);
    });
  }
});
