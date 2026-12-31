import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the home page': ({ page }) => page.goto('/'),

  'the closing section should lead to online booking': async ({ getByE2e }) => {
    const link = getByE2e('home:booking-cta').getByRole('link');
    await expect(link).toHaveAccessibleName('UMÓW WIZYTĘ ONLINE');
    await expect(link).toHaveAttribute('href', /^https:\/\/booksy\.com\//);
    await expect(link).toHaveAttribute('target', '_blank');
  },
  'the booking preview should be hidden from screen readers': async ({
    getByE2e,
  }) => {
    const section = getByE2e('home:booking-cta');
    await expect(section.getByText('Czerwiec 2024').first()).toBeAttached();
    expect(await section.ariaSnapshot()).not.toContain('Czerwiec');
  },
} satisfies CommandRegistry<Ctx>;

describe('home closing booking section', () => {
  test('lets visitor book at the end of the page', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['the closing section should lead to online booking'],
    );
  });

  test('keeps the decorative preview away from screen readers', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['the booking preview should be hidden from screen readers'],
    );
  });
});
