import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

type Scheme = 'light' | 'dark';

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'my system uses the scheme': ({ page }, colorScheme: Scheme) =>
    page.emulateMedia({ colorScheme }),
  'im on the home page': ({ page }) => page.goto('/'),
  'i reload the page': ({ page }) => page.reload(),
  'i activate the theme toggle by keyboard': ({ getByE2e }) =>
    getByE2e('home:theme-toggle').press('Enter'),
  'i scroll down': ({ page }) => page.mouse.wheel(0, 900),

  'the page should use the theme': ({ page }, theme: Scheme) =>
    expect(page.locator('html')).toHaveAttribute('data-theme', theme),
  'the theme toggle should offer': ({ getByE2e }, name: string) =>
    expect(getByE2e('home:theme-toggle')).toHaveAccessibleName(name),
  'the navbar should not be elevated': ({ page }) =>
    expect(page.getByRole('banner')).not.toHaveAttribute('data-scrolled'),
  'the navbar should be elevated': ({ page }) =>
    expect(page.getByRole('banner')).toHaveAttribute('data-scrolled'),
} satisfies CommandRegistry<Ctx>;

describe('home theme', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`follows the ${scheme} system preference by default`, async ({
      e2e,
    }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['my system uses the scheme', scheme],
        ['im on the home page'],
        ['the page should use the theme', scheme],
      );
    });
  }

  test('toggle switches back and forth and names the next theme', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['my system uses the scheme', 'light'],
      ['im on the home page'],
      ['the theme toggle should offer', 'Włącz ciemny motyw'],
      ['i activate the theme toggle by keyboard'],
      ['the page should use the theme', 'dark'],
      ['the theme toggle should offer', 'Włącz jasny motyw'],
      ['i activate the theme toggle by keyboard'],
      ['the page should use the theme', 'light'],
      ['the theme toggle should offer', 'Włącz ciemny motyw'],
    );
  });

  test('chosen theme survives a reload', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['my system uses the scheme', 'dark'],
      ['im on the home page'],
      ['i activate the theme toggle by keyboard'],
      ['the page should use the theme', 'light'],
      ['i reload the page'],
      ['the page should use the theme', 'light'],
    );
  });

  test('changes with the system while visitor has not chosen', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['my system uses the scheme', 'light'],
      ['im on the home page'],
      ['the page should use the theme', 'light'],
      ['my system uses the scheme', 'dark'],
      ['the page should use the theme', 'dark'],
      ['the theme toggle should offer', 'Włącz jasny motyw'],
    );
  });

  test('ignores system changes once visitor has chosen', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['my system uses the scheme', 'light'],
      ['im on the home page'],
      ['i activate the theme toggle by keyboard'],
      ['my system uses the scheme', 'dark'],
      ['my system uses the scheme', 'light'],
      ['the page should use the theme', 'dark'],
    );
  });
});

test('navbar gets elevated after scrolling', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i have already declined optional cookies'],
    ['im on the home page'],
    ['the navbar should not be elevated'],
    ['i scroll down'],
    ['the navbar should be elevated'],
  );
});
