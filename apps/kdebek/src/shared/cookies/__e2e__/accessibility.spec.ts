import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { expectNoA11yViolations } from '@/__e2e__/axe';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const commands = {
  'my system uses the scheme': ({ page }, colorScheme: 'light' | 'dark') =>
    page.emulateMedia({ colorScheme }),
  'i have already made a cookie choice': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the home page': ({ page }) => page.goto('/'),
  'i click customize': ({ getByE2e }) => getByE2e('cookies:customize').click(),

  'the cookie banner should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:banner')).toBeVisible({ timeout: 8000 }),
  'the cookie preferences view should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:preferences')).toBeVisible(),
  'the cookie reopen trigger should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:reopen')).toBeVisible({ timeout: 8000 }),
  'the dialog should be announced as': ({ getByE2e }, name: string) =>
    expect(getByE2e('cookies:dialog')).toHaveAccessibleName(name),

  'it should have no wcag violations': ({ page }) =>
    expectNoA11yViolations(page),
} satisfies CommandRegistry<Ctx>;

for (const scheme of ['light', 'dark'] as const) {
  describe(`cookies consent accessibility in ${scheme} mode`, () => {
    test('consent banner has no automatic wcag violations', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['my system uses the scheme', scheme],
        ['im on the home page'],
        ['the cookie banner should be visible'],
        ['the dialog should be announced as', 'Twoja prywatność ma znaczenie'],
        ['it should have no wcag violations'],
      );
    });

    test('preferences view has no automatic wcag violations', async ({
      e2e,
    }) => {
      await interpreter(commands, e2e)(
        ['my system uses the scheme', scheme],
        ['im on the home page'],
        ['the cookie banner should be visible'],
        ['i click customize'],
        ['the cookie preferences view should be visible'],
        [
          'the dialog should be announced as',
          'Zarządzaj preferencjami cookies',
        ],
        ['it should have no wcag violations'],
      );
    });

    test('reopen trigger has no automatic wcag violations', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['my system uses the scheme', scheme],
        ['i have already made a cookie choice'],
        ['im on the home page'],
        ['the cookie reopen trigger should be visible'],
        ['it should have no wcag violations'],
      );
    });
  });
}
