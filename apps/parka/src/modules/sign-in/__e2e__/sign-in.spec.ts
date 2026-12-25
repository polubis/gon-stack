import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { signInAsTestUser } from '@/__e2e__/session';
import { test, type Ctx } from '@/__e2e__/test';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';

const EMAIL = 'ada@parka.test';
const PASSWORD = 'secret1';

const commands = {
  'i am a visitor of the sign-in page': async ({ page, getByE2e }) => {
    await page.route(`**${API_ROUTER.authLogin()}`, async (route) => {
      const { password } = route.request().postDataJSON() as {
        password: string;
      };
      if (password !== PASSWORD)
        return route.fulfill({
          json: {
            code: 400,
            type: 'bad-request',
            message: 'Invalid login credentials',
          },
        });
      await signInAsTestUser(page);
      return route.fulfill({
        status: 302,
        headers: { Location: APP_ROUTER.finance() },
      });
    });
    await page.goto(APP_ROUTER.signIn());
    await expect(getByE2e('auth:main')).toBeVisible();
    // The island is ready once React owns the form.
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  },
  'i type a wrong password and press Enter': async ({ getByE2e }) => {
    await getByE2e('auth:email').fill(EMAIL);
    await getByE2e('auth:password').fill('not-mine');
    await getByE2e('auth:password').press('Enter');
  },
  'i am told why i was refused': async ({ page }) => {
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('SIGN_IN_REJECTED');
    await expect(alert).toContainText('Invalid login credentials');
  },
  'i correct the password and retry': async ({ getByE2e }) => {
    await getByE2e('auth:password').fill(PASSWORD);
    await getByE2e('ui:error-retry').click();
  },
  'i land in the app': async ({ page }) => {
    await expect(page).toHaveURL(
      new RegExp(`${APP_ROUTER.finance()}(\\?.*)?$`),
    );
  },
} satisfies CommandRegistry<Ctx>;

test('a refused visitor corrects the password and gets in', async ({ e2e }) => {
  const run = interpreter(commands, e2e);
  await run(['i am a visitor of the sign-in page']);
  await run(['i type a wrong password and press Enter']);
  await run(['i am told why i was refused']);
  await run(['i correct the password and retry']);
  await run(['i land in the app']);
});
