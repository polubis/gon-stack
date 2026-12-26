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
  'i open a shared link': async ({ page }) => {
    await page.route('**/api/share/open/', (route) =>
      route.fulfill({
        json: { code: 401, type: 'password-required', message: 'Password' },
      }),
    );
    await page.goto(`${APP_ROUTER.share()}kurs/`);
  },
  'i follow the policy link into a new tab': async ({ page, getByE2e }) => {
    const opened = page.context().waitForEvent('page');
    await getByE2e('share-preview:policy-link').click();
    const policy = await opened;
    await expect(policy.getByRole('main')).toContainText('parka:exam-session');
    await expect(page).toHaveURL(/\/share\/kurs\/$/);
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

test('a signed-in user learns what device recognition stores', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i open the privacy policy'],
    ['the policy explains', 'parka:device-id'],
    ['the policy explains', /model, system, przeglądarkę i rozmiar\s+ekranu/],
    ['the policy explains', /parka:form-memory/],
    ['the page has no wcag violations'],
  );
});

test('a visitor of a shared link reaches the policy and keeps the link open', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i open a shared link'],
    ['the page has no wcag violations'],
    ['i follow the policy link into a new tab'],
  );
});
