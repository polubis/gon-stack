import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { expectNoA11yViolations } from '@/__e2e__/axe';
import { findMailLink, registerAndConfirm } from '@/__e2e__/mailbox';
import { test, type Ctx } from '@/__e2e__/test';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * VYB-1536. Real local Supabase and Mailpit through the built worker: a real
 * account asks for a link, follows it, and signs in with the new password.
 */

const EMAIL = `e2e-reset-${Date.now()}@parka.test`;
const OLD_PASSWORD = 'secret123';
const NEW_PASSWORD = 'secret456';
const RECOVERY_LINK =
  /https?:\/\/[^\s"'<>()]+\/reset-password\/#token_hash=[\w-]+/;

const hydrated = (page: Page) =>
  expect(page.locator('astro-island[ssr]')).toHaveCount(0);

let link = '';

const commands = {
  'i have an account and signed out': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, OLD_PASSWORD);
    await ctx.page.context().clearCookies();
  },
  'i ask for a reset link from the sign-in page': async ({
    page,
    getByE2e,
  }) => {
    await page.goto(APP_ROUTER.signIn());
    await hydrated(page);
    await getByE2e('auth:forgot').click();
    await hydrated(page);
    await getByE2e('auth:email').fill(EMAIL);
    await getByE2e('auth:submit').click();
    await expect(getByE2e('auth:status')).toContainText(
      'Jeśli konto z tym adresem istnieje',
    );
    await expectNoA11yViolations(page);
  },
  'i open the link from the email': async ({ page }) => {
    await expect
      .poll(
        async () =>
          (link = (await findMailLink(page, EMAIL, RECOVERY_LINK)) ?? ''),
        { message: `recovery email for ${EMAIL}`, timeout: 10_000 },
      )
      .not.toBe('');
    await page.goto(link);
    await hydrated(page);
  },
  'i set a new password': async ({ page, getByE2e }) => {
    await expectNoA11yViolations(page);
    await getByE2e('auth:password').fill(NEW_PASSWORD);
    await getByE2e('auth:submit').click();
    await expect(getByE2e('auth:status')).toContainText(
      'Hasło zostało zmienione.',
    );
  },
  'the old password is refused': async ({ page, getByE2e }) => {
    await page.goto(APP_ROUTER.signIn());
    await hydrated(page);
    await getByE2e('auth:email').fill(EMAIL);
    await getByE2e('auth:password').fill(OLD_PASSWORD);
    await getByE2e('auth:submit').click();
    await expect(page.getByRole('alert')).toContainText(
      'Błędny e-mail lub hasło.',
    );
  },
  'the new password signs me in': async ({ page, getByE2e }) => {
    await getByE2e('auth:password').fill(NEW_PASSWORD);
    await getByE2e('auth:submit').click();
    await expect(page).toHaveURL(
      new RegExp(`${APP_ROUTER.finance()}(\\?.*)?$`),
    );
  },
  'the used link offers me a new one': async ({ page, getByE2e }) => {
    await page.context().clearCookies();
    await page.goto(link);
    await hydrated(page);
    await getByE2e('auth:password').fill('secret789');
    await getByE2e('auth:submit').click();
    await expect(page.getByRole('alert')).toContainText('RESET_LINK_INVALID');
    await expectNoA11yViolations(page);
    await getByE2e('ui:error-retry').click();
    await expect(page).toHaveURL(new RegExp(APP_ROUTER.forgotPassword()));
  },
  'asking again and again is slowed down': async ({ page, getByE2e }) => {
    await hydrated(page);
    await getByE2e('auth:email').fill(EMAIL);
    // Three an address in ten minutes; the first went out above.
    for (let i = 0; i < 2; i++) {
      await getByE2e('auth:submit').click();
      await expect(getByE2e('auth:status')).toBeVisible();
    }
    await getByE2e('auth:submit').click();
    await expect(page.getByRole('alert')).toContainText('Zbyt wiele prób.');
  },
} satisfies CommandRegistry<Ctx>;

test('a forgotten password is replaced through the emailed link', async ({
  e2e,
}) => {
  await e2e.page.setViewportSize({ width: 320, height: 640 });
  const run = interpreter(commands, e2e);
  await run(['i have an account and signed out']);
  await run(['i ask for a reset link from the sign-in page']);
  await run(['i open the link from the email']);
  await run(['i set a new password']);
  await run(['the old password is refused']);
  await run(['the new password signs me in']);
  await run(['the used link offers me a new one']);
  await run(['asking again and again is slowed down']);
});
