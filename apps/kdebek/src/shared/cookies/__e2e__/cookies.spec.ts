import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedAcceptedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';
import { viewports } from '@/__e2e__/viewports';

const { describe } = test;

type FocusableId = 'cookies:policy-link' | 'cookies:accept-all';

const commands = {
  'im on the home page': ({ page }) => page.goto('/'),
  'im on the privacy policy page': ({ page }) =>
    page.goto('/polityka-prywatnosci/'),
  'i have already accepted all cookies': ({ page }) =>
    seedAcceptedConsent(page),

  'the cookie banner should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:banner')).toBeVisible({ timeout: 8000 }),
  'the cookie preferences view should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:preferences')).toBeVisible(),
  'the cookie dialog should be closed': ({ getByE2e }) =>
    expect(getByE2e('cookies:dialog')).toBeHidden(),
  'the cookie reopen trigger should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:reopen')).toBeVisible({ timeout: 8000 }),

  'i click accept all': ({ getByE2e }) =>
    getByE2e('cookies:accept-all').click(),
  'i click reject all': ({ getByE2e }) =>
    getByE2e('cookies:reject-all').click(),
  'i click customize': ({ getByE2e }) => getByE2e('cookies:customize').click(),
  'i click back': ({ getByE2e }) => getByE2e('cookies:back').click(),
  'i click save preferences': ({ getByE2e }) =>
    getByE2e('cookies:save-preferences').click(),
  'i click the reopen trigger': ({ getByE2e }) =>
    getByE2e('cookies:reopen').click(),

  'i toggle the performance category': ({ getByE2e }) =>
    getByE2e('cookies:toggle:performance').click(),
  'i follow the policy link': ({ getByE2e }) =>
    getByE2e('cookies:policy-link').click(),
  'my browser blocks storage': ({ page }) =>
    page.addInitScript(() => {
      const blocked = () => {
        throw new DOMException('blocked', 'SecurityError');
      };
      Storage.prototype.getItem = blocked;
      Storage.prototype.setItem = blocked;
    }),

  'the necessary category should be checked and disabled': async ({
    getByE2e,
  }) => {
    const toggle = getByE2e('cookies:toggle:necessary');
    await expect(toggle).toBeChecked();
    await expect(toggle).toBeDisabled();
  },
  'the performance category should be checked': ({ getByE2e }) =>
    expect(getByE2e('cookies:toggle:performance')).toBeChecked(),
  'i reload the page': ({ page }) => page.reload(),
  'i press': ({ page }, key: string) => page.keyboard.press(key),
  'the performance category should be unchecked': ({ getByE2e }) =>
    expect(getByE2e('cookies:toggle:performance')).not.toBeChecked(),
  'i should be on the privacy policy page': ({ page }) =>
    expect(page).toHaveURL('/polityka-prywatnosci/'),
  'the focus should be inside the dialog': ({ getByE2e }) =>
    expect(getByE2e('cookies:dialog').locator(':focus')).toHaveCount(1),
  'the focus should be on': ({ getByE2e }, id: FocusableId) =>
    expect(getByE2e(id)).toBeFocused(),
  'the page behind should be unreachable': ({ page }) =>
    expect(page.getByRole('main')).toHaveCount(0),
  'the page behind should be reachable': ({ page }) =>
    expect(page.getByRole('main')).toBeVisible(),
} satisfies CommandRegistry<Ctx>;

describe('cookies consent navigation', () => {
  test('shows the consent banner on first visit', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
    );
  });

  test('takes visitor from the banner to the privacy policy', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i follow the policy link'],
      ['i should be on the privacy policy page'],
      ['the cookie dialog should be closed'],
    );
  });

  test('lets a visitor open preferences from the banner and return without consenting', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click customize'],
      ['the cookie preferences view should be visible'],
      ['i click back'],
      ['the cookie banner should be visible'],
    );
  });

  test('always keeps the necessary category on and disabled', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click customize'],
      ['the cookie preferences view should be visible'],
      ['the necessary category should be checked and disabled'],
    );
  });

  test('lets a visitor toggle optional categories independently', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click customize'],
      ['i toggle the performance category'],
      ['the performance category should be checked'],
    );
  });

  test('accepts all cookies from the banner and reveals the reopen trigger', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click accept all'],
      ['the cookie dialog should be closed'],
      ['the cookie reopen trigger should be visible'],
      ['i reload the page'],
      ['i click the reopen trigger'],
      ['the performance category should be checked'],
    );
  });

  test('rejects optional cookies from the banner in one click', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click reject all'],
      ['the cookie dialog should be closed'],
      ['the cookie reopen trigger should be visible'],
      ['i reload the page'],
      ['i click the reopen trigger'],
      ['the performance category should be unchecked'],
    );
  });

  test('saves only the selected cookie categories', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click customize'],
      ['i toggle the performance category'],
      ['i click save preferences'],
      ['the cookie dialog should be closed'],
      ['the cookie reopen trigger should be visible'],
      ['i reload the page'],
      ['i click the reopen trigger'],
      ['the performance category should be checked'],
    );
  });

  test('skips the banner when consent was already given', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already accepted all cookies'],
      ['im on the home page'],
      ['the cookie reopen trigger should be visible'],
      ['the cookie dialog should be closed'],
    );
  });

  test('reopens preferences from the trigger and closes fully instead of falling back to the banner', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already accepted all cookies'],
      ['im on the home page'],
      ['the cookie reopen trigger should be visible'],
      ['i click the reopen trigger'],
      ['the cookie preferences view should be visible'],
      ['i click back'],
      ['the cookie dialog should be closed'],
    );
  });

  test('lets a visitor manage cookies on the privacy policy page without a banner', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the privacy policy page'],
      ['the cookie reopen trigger should be visible'],
      ['the cookie dialog should be closed'],
      ['i click the reopen trigger'],
      ['the cookie preferences view should be visible'],
      ['i toggle the performance category'],
      ['i click save preferences'],
      ['the cookie dialog should be closed'],
      ['the cookie reopen trigger should be visible'],
      ['i reload the page'],
      ['i click the reopen trigger'],
      ['the performance category should be checked'],
    );
  });
});

describe('cookies consent dialog behaviour', () => {
  test('moves focus into the dialog and keeps it there', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['the focus should be on', 'cookies:policy-link'],
      ['i press', 'Shift+Tab'],
      ['the focus should be on', 'cookies:accept-all'],
      ['i press', 'Tab'],
      ['the focus should be on', 'cookies:policy-link'],
    );
  });

  test('cannot be dismissed without a choice', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i press', 'Escape'],
      ['the cookie banner should be visible'],
    );
  });

  test('blocks the page behind until visitor decides', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['the page behind should be unreachable'],
      ['i click reject all'],
      ['the page behind should be reachable'],
    );
  });

  test('lets visitor switch a category on and off again', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click customize'],
      ['the performance category should be unchecked'],
      ['i toggle the performance category'],
      ['i toggle the performance category'],
      ['the performance category should be unchecked'],
      ['i click save preferences'],
      ['i reload the page'],
      ['i click the reopen trigger'],
      ['the performance category should be unchecked'],
    );
  });

  test('moves focus into preferences opened from the trigger', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already accepted all cookies'],
      ['im on the home page'],
      ['the cookie reopen trigger should be visible'],
      ['i click the reopen trigger'],
      ['the focus should be inside the dialog'],
    );
  });

  test('lets visitor decide even when storage is blocked', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['my browser blocks storage'],
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click reject all'],
      ['the cookie dialog should be closed'],
      ['the cookie reopen trigger should be visible'],
    );
  });

  test('remembers a rejection after a reload', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click reject all'],
      ['i reload the page'],
      ['the cookie reopen trigger should be visible'],
      ['the cookie dialog should be closed'],
      ['i click the reopen trigger'],
      ['the performance category should be unchecked'],
    );
  });
});

for (const [name, viewport] of Object.entries(viewports)) {
  describe(`cookies consent visuals - ${name}`, () => {
    test.use({ viewport });

    // Screenshotting the dialog locator itself (not the full page) crops
    // the capture to the modal's own bounding box, so whatever page content
    // sits behind the overlay never leaks into the baseline image.
    const visualCommands = {
      ...commands,
      'the cookie banner should match its visual baseline': ({ getByE2e }) =>
        expect(getByE2e('cookies:dialog')).toHaveScreenshot(
          `cookies-banner-${name}.png`,
        ),
      'the cookie preferences view should match its visual baseline': ({
        getByE2e,
      }) =>
        expect(getByE2e('cookies:dialog')).toHaveScreenshot(
          `cookies-preferences-${name}.png`,
        ),
    } satisfies CommandRegistry<Ctx>;

    test('cookie banner matches visual baseline', async ({ e2e }) => {
      await interpreter(visualCommands, e2e)(
        ['im on the home page'],
        ['the cookie banner should be visible'],
        ['the cookie banner should match its visual baseline'],
      );
    });

    test('cookie preferences view matches visual baseline', async ({ e2e }) => {
      await interpreter(visualCommands, e2e)(
        ['im on the home page'],
        ['the cookie banner should be visible'],
        ['i click customize'],
        ['the cookie preferences view should be visible'],
        ['the cookie preferences view should match its visual baseline'],
      );
    });
  });
}
