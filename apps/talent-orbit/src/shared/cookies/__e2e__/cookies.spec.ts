import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { expectNoWcagViolations } from '@/__e2e__/axe';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const commands = {
  'im a first time visitor': async ({ page, getByE2e }) => {
    await page.goto('/');
    await expect(getByE2e('cookies:banner')).toBeVisible();
    // The banner is server rendered; clicks count only once islands hydrate.
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  },
  'i accept all cookies': ({ getByE2e }) =>
    getByE2e('cookies:accept-all').click(),
  'i open cookie preferences': ({ getByE2e }) =>
    getByE2e('cookies:manage-preferences').click(),
  'i reopen cookie settings': ({ getByE2e }) =>
    getByE2e('cookies:reopen').click(),
  'i switch on': ({ page }, name: string) =>
    page.getByRole('switch', { name }).click(),
  'i save my preferences': ({ getByE2e }) =>
    getByE2e('cookies:save-preferences').click(),
  'i press escape': ({ page }) => page.keyboard.press('Escape'),
  'i reload the page': async ({ page }) => {
    await page.reload();
  },
  'i go to': async ({ page }, path: string) => {
    await page.goto(path);
  },
  'the preferences should be open': ({ getByE2e }) =>
    expect(getByE2e('cookies:preferences')).toBeVisible(),
  'focus should stay inside the preferences': async ({ page, getByE2e }) => {
    for (let step = 0; step < 10; step++) {
      await page.keyboard.press('Tab');
      await expect(
        getByE2e('cookies:preferences').locator(':focus'),
      ).toHaveCount(1);
    }
  },
  'the switch should be': ({ page }, name: string, state: 'on' | 'off') =>
    expect(page.getByRole('switch', { name })).toBeChecked({
      checked: state === 'on',
    }),
  'i should not be asked again': async ({ getByE2e }) => {
    await expect(getByE2e('cookies:reopen')).toBeVisible();
    await expect(getByE2e('cookies:banner')).toBeHidden();
  },
  'the banner should be back': ({ getByE2e }) =>
    expect(getByE2e('cookies:banner')).toBeVisible(),
  'it should have no wcag violations': expectNoWcagViolations,
} satisfies CommandRegistry<Ctx>;

describe('cookie consent', () => {
  test('remembers the choice on other pages and reloads', async ({
    page,
    getByE2e,
  }) => {
    await interpreter(commands, { page, getByE2e })(
      ['im a first time visitor'],
      ['i accept all cookies'],
      ['i reload the page'],
      ['i should not be asked again'],
      ['i go to', '/sign-in/'],
      ['i should not be asked again'],
    );
  });

  test('keeps the chosen categories after a reload', async ({
    page,
    getByE2e,
  }) => {
    await interpreter(commands, { page, getByE2e })(
      ['im a first time visitor'],
      ['i open cookie preferences'],
      ['i switch on', 'Analytics'],
      ['i save my preferences'],
      ['i reload the page'],
      ['i reopen cookie settings'],
      ['the switch should be', 'Analytics', 'on'],
      ['the switch should be', 'Marketing', 'off'],
    );
  });

  test('keeps keyboard focus in an accessible dialog until escape', async ({
    page,
    getByE2e,
  }) => {
    await interpreter(commands, { page, getByE2e })(
      ['im a first time visitor'],
      ['i open cookie preferences'],
      ['the preferences should be open'],
      ['it should have no wcag violations'],
      ['focus should stay inside the preferences'],
      ['i press escape'],
      ['the banner should be back'],
    );
  });
});
