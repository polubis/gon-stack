import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';

const commands = {
  'i am a visitor of the sign-up page': async ({ page, getByE2e }) => {
    await page.route(`**${API_ROUTER.authRegister()}`, (route) =>
      route.fulfill({ json: { code: 200, ok: true } }),
    );
    await page.goto(APP_ROUTER.signUp());
    await expect(getByE2e('auth:main')).toBeVisible();
    // The island is ready once React owns the form.
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  },
  'i send a password that is too short': async ({ getByE2e }) => {
    await getByE2e('auth:email').fill('ada@parka.test');
    await getByE2e('auth:password').fill('12345');
    await getByE2e('auth:submit').click();
  },
  'i am asked to correct it': async ({ page }) => {
    await expect(page.getByRole('alert')).toContainText(
      'SIGN_UP_INVALID_INPUT',
    );
  },
  'i send a long enough password': async ({ getByE2e }) => {
    await getByE2e('auth:password').fill('secret1');
    await getByE2e('auth:submit').click();
  },
  'i am asked to confirm my e-mail': async ({ page }) => {
    await expect(page.getByRole('status')).toContainText(
      'potwierdź rejestrację',
    );
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page).toHaveURL(new RegExp(`${APP_ROUTER.signUp()}$`));
  },
} satisfies CommandRegistry<Ctx>;

test('a new visitor fixes the password and waits for the e-mail', async ({
  e2e,
}) => {
  const run = interpreter(commands, e2e);
  await run(['i am a visitor of the sign-up page']);
  await run(['i send a password that is too short']);
  await run(['i am asked to correct it']);
  await run(['i send a long enough password']);
  await run(['i am asked to confirm my e-mail']);
});
