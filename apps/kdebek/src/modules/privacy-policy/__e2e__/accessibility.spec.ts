import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { expectNoA11yViolations } from '@/__e2e__/axe';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'i prefer the dark color scheme': ({ page }) =>
    page.emulateMedia({ colorScheme: 'dark' }),
  'im on the privacy policy page': ({ page }) =>
    page.goto('/polityka-prywatnosci/'),
  'it should have no wcag violations': ({ page }) =>
    expectNoA11yViolations(page),
} satisfies CommandRegistry<Ctx>;

test('privacy policy page has no automatic wcag violations', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i have already declined optional cookies'],
    ['im on the privacy policy page'],
    ['it should have no wcag violations'],
  );
});

test('privacy policy page has no automatic wcag violations in dark mode', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i prefer the dark color scheme'],
    ['i have already declined optional cookies'],
    ['im on the privacy policy page'],
    ['it should have no wcag violations'],
  );
});
