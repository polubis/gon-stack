import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { expectNoA11yViolations } from '@/__e2e__/axe';
import { APP_ROUTER } from '@/shared/router/routes';

const commands = {
  'i open the privacy policy': async ({ page }) => {
    await page.goto(APP_ROUTER.privacyPolicy());
  },
  'the policy explains': async ({ getByE2e }, text: string | RegExp) => {
    await expect(getByE2e('privacy:main')).toContainText(text);
  },
  'the page has no wcag violations': async ({ page }) => {
    await expectNoA11yViolations(page);
  },
} satisfies CommandRegistry<Ctx>;

test('a visitor learns what the anonymous device id is used for', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i open the privacy policy'],
    ['the policy explains', 'losowy identyfikator urządzenia'],
    ['the policy explains', 'parka:exam-session'],
    ['the policy explains', /ocenami rolek.*wynikami egzaminów/s],
    ['the policy explains', /nie mają terminu automatycznego usunięcia/],
    ['the page has no wcag violations'],
  );
});
