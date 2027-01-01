import { expect, type Page } from '@playwright/test';
import { APP_ROUTER } from '@/shared/router/routes';
import type { Ctx } from './test';

/** Local Supabase mail server (Mailpit) web/API port from `supabase/config.toml`. */
const MAILBOX_URL = 'http://localhost:54324';
const CONFIRM_LINK = /https?:\/\/[^\s"<>]+\/auth\/v1\/verify\?[^\s"<>]+/;

type Message = { ID: string };

/** First match of `pattern` in the newest mail sent to `email`. */
export const findMailLink = async (
  page: Page,
  email: string,
  pattern: RegExp,
): Promise<string | null> => {
  const search = await page.request.get(
    `${MAILBOX_URL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
  );
  if (!search.ok()) return null;

  const { messages } = (await search.json()) as { messages: Message[] };
  if (!messages.length) return null;

  const message = await page.request.get(
    `${MAILBOX_URL}/api/v1/message/${messages[0]!.ID}`,
  );
  const { Text } = (await message.json()) as { Text: string };
  return pattern.exec(Text)?.[0] ?? null;
};

/**
 * Registers `email` through the sign-up form, then follows the confirmation
 * link from the local mailbox in the same browser context (the PKCE verifier
 * cookie lives there) so the session lands on `/app/` of the same origin, also
 * on a worktree port. A new account opens the one-time finance tour there; it is
 * closed unless `keepTour` is set.
 */
export const registerAndConfirm = async (
  { page, getByE2e }: Ctx,
  email: string,
  password: string,
  keepTour = false,
): Promise<void> => {
  await page.goto(APP_ROUTER.signUp());
  await page.waitForLoadState('networkidle');
  const { origin } = new URL(page.url());
  await getByE2e('auth:email').fill(email);
  await getByE2e('auth:password').fill(password);
  await getByE2e('auth:submit').click();
  await expect(page.getByRole('status')).toContainText(
    /potwierdź rejestrację/i,
  );

  let link: string | null = null;
  await expect
    .poll(async () => (link = await findMailLink(page, email, CONFIRM_LINK)), {
      message: `confirmation email for ${email}`,
      timeout: 10_000,
    })
    .not.toBeNull();

  await page.goto(link!);
  // The tour adds `?modal=tour` as soon as it opens.
  await page.waitForURL(
    (url) =>
      url.origin === origin && url.pathname.startsWith(APP_ROUTER.finance()),
  );
  if (keepTour) return;
  await getByE2e('finance-tour:close').click();
  await expect(getByE2e('finance-tour:dialog')).toBeHidden();
};
