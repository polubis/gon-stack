import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { expectNoA11yViolations } from '@/__e2e__/axe';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';
import { phone } from '@/__e2e__/viewports';

const { describe } = test;

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'i prefer the dark color scheme': ({ page }) =>
    page.emulateMedia({ colorScheme: 'dark' }),
  'im on the home page': ({ page }) => page.goto('/'),
  'i open the mobile menu': ({ getByE2e }) =>
    getByE2e('home:nav-toggle').click(),
  'i open the company offer': ({ getByE2e }) =>
    getByE2e('home:offer-tab:company').click(),
  'it should have no wcag violations': ({ page }) =>
    expectNoA11yViolations(page),
} satisfies CommandRegistry<Ctx>;

describe('home page accessibility', () => {
  test('has no automatic wcag violations', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['it should have no wcag violations'],
    );
  });

  test('has no automatic wcag violations in dark mode', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i prefer the dark color scheme'],
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['it should have no wcag violations'],
    );
  });

  describe('on a phone', () => {
    test.use({ viewport: phone });

    test('open menu has no wcag violations', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['i open the mobile menu'],
        ['it should have no wcag violations'],
      );
    });
  });
});
