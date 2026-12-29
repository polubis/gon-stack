import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import {
  COOKIE_CONSENT_STORAGE_KEY,
  seedAcceptedConsent,
  seedDeclinedConsent,
} from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';
import { viewports } from '@/__e2e__/visual';

const { describe } = test;

const categoryLabel = {
  necessary: 'Niezbędne',
  performance: 'Wydajnościowe',
} as const;

const readStoredPreferences = (page: Page) =>
  page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw).preferences : null;
  }, COOKIE_CONSENT_STORAGE_KEY);

type FocusableId =
  | 'cookies:policy-link'
  | 'cookies:customize'
  | 'cookies:reject-all'
  | 'cookies:accept-all';

const commands = {
  'im on the home page': ({ page }) => page.goto('/'),
  'im on the privacy policy page': ({ page }) =>
    page.goto('/polityka-prywatnosci/'),
  'the policy link should point to the privacy policy page': ({ getByE2e }) =>
    expect(getByE2e('cookies:policy-link')).toHaveAttribute(
      'href',
      '/polityka-prywatnosci/',
    ),
  'the accept button should keep its primary green background': ({
    getByE2e,
  }) =>
    expect(getByE2e('cookies:accept-all')).toHaveCSS(
      'background-color',
      'rgb(11, 173, 103)',
    ),
  'i have already accepted all cookies': ({ page }) =>
    seedAcceptedConsent(page),
  'i have already rejected optional cookies': ({ page }) =>
    seedDeclinedConsent(page),

  'the cookie banner should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:banner')).toBeVisible({ timeout: 8000 }),
  'the cookie preferences view should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:preferences')).toBeVisible(),
  'the cookie dialog should be closed': ({ page }) =>
    expect(page.getByRole('dialog')).toHaveCount(0),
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

  'i toggle the performance category': ({ page }) =>
    page.getByRole('switch', { name: categoryLabel.performance }).click(),

  'the necessary category should be checked and disabled': async ({ page }) => {
    const toggle = page.getByRole('switch', {
      name: categoryLabel.necessary,
    });
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(toggle).toBeDisabled();
  },
  'the performance category should be checked': ({ page }) =>
    expect(
      page.getByRole('switch', { name: categoryLabel.performance }),
    ).toHaveAttribute('aria-checked', 'true'),
  'no optional category should be stored as accepted': async ({ page }) => {
    expect(await readStoredPreferences(page)).toEqual({
      necessary: true,
      performance: false,
    });
  },

  'all cookie categories should be stored as accepted': async ({ page }) => {
    expect(await readStoredPreferences(page)).toEqual({
      necessary: true,
      performance: true,
    });
  },
  'i reload the page': ({ page }) => page.reload(),
  // A window flag survives only as long as the document does.
  'i mark the current document': ({ page }) =>
    page.evaluate(() => {
      Object.assign(window, { isSameDocument: true });
    }),
  'the page should have reloaded': async ({ page }) => {
    await page.waitForFunction(() => !('isSameDocument' in window));
  },
  'the page should not have reloaded': async ({ page }) => {
    expect(await page.evaluate(() => 'isSameDocument' in window)).toBe(true);
  },
  'i press': ({ page }, key: string) => page.keyboard.press(key),
  'the performance category should be unchecked': ({ page }) =>
    expect(
      page.getByRole('switch', { name: categoryLabel.performance }),
    ).toHaveAttribute('aria-checked', 'false'),
  'the focus should be on': ({ getByE2e }, id: FocusableId) =>
    expect(getByE2e(id)).toBeFocused(),
  'the page behind should be unreachable': ({ page }) =>
    expect(page.getByRole('main')).toHaveCount(0),
  'the page behind should be reachable': ({ page }) =>
    expect(page.getByRole('main')).toBeVisible(),
} satisfies CommandRegistry<Ctx>;

describe('cookies consent navigation', () => {
  test('links the banner policy link to the privacy policy page', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['the policy link should point to the privacy policy page'],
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
      ['i click back'],
      ['the cookie dialog should be closed'],
    );
  });

  test('styles banner buttons with the primary color on the home page', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['the accept button should keep its primary green background'],
    );
  });

  test('shows the consent banner on first visit', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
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
      ['all cookie categories should be stored as accepted'],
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
      ['no optional category should be stored as accepted'],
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
      ['all cookie categories should be stored as accepted'],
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
});

describe('cookies consent dialog behaviour', () => {
  test('lets a visitor withdraw performance consent and reloads the page', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click accept all'],
      ['i click the reopen trigger'],
      ['the performance category should be checked'],
      ['i toggle the performance category'],
      ['i mark the current document'],
      ['i click save preferences'],
      ['the page should have reloaded'],
      ['the cookie reopen trigger should be visible'],
      ['the cookie dialog should be closed'],
      ['no optional category should be stored as accepted'],
    );
  });

  test('keeps the page when a choice is saved without withdrawing', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i mark the current document'],
      ['i click accept all'],
      ['the cookie dialog should be closed'],
      ['the page should not have reloaded'],
    );
  });

  test('remembers an acceptance after a reload', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click accept all'],
      ['i reload the page'],
      ['the cookie reopen trigger should be visible'],
      ['the cookie dialog should be closed'],
      ['i click the reopen trigger'],
      ['the performance category should be checked'],
    );
  });

  test('lets a keyboard user reject optional cookies', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['the focus should be on', 'cookies:policy-link'],
      ['i press', 'Tab'],
      ['the focus should be on', 'cookies:customize'],
      ['i press', 'Tab'],
      ['the focus should be on', 'cookies:reject-all'],
      ['i press', 'Enter'],
      ['the cookie dialog should be closed'],
      ['no optional category should be stored as accepted'],
    );
  });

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
      ['no optional category should be stored as accepted'],
    );
  });

  test('forgets an unsaved switch-on after going back', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already rejected optional cookies'],
      ['im on the home page'],
      ['the cookie reopen trigger should be visible'],
      ['i click the reopen trigger'],
      ['i toggle the performance category'],
      ['i click back'],
      ['i click the reopen trigger'],
      ['the performance category should be unchecked'],
      ['i click save preferences'],
      ['no optional category should be stored as accepted'],
    );
  });

  test('forgets an unsaved switch-off after going back', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already accepted all cookies'],
      ['im on the home page'],
      ['the cookie reopen trigger should be visible'],
      ['i click the reopen trigger'],
      ['i toggle the performance category'],
      ['i click back'],
      ['i click the reopen trigger'],
      ['the performance category should be checked'],
      ['i click save preferences'],
      ['all cookie categories should be stored as accepted'],
    );
  });

  test('forgets unsaved switches after going back to the banner', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click customize'],
      ['i toggle the performance category'],
      ['i click back'],
      ['i click customize'],
      ['the performance category should be unchecked'],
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
      'the cookie banner should match its visual baseline': ({ page }) =>
        expect(page.getByRole('dialog')).toHaveScreenshot(
          `cookies-banner-${name}.png`,
        ),
      'the cookie preferences view should match its visual baseline': ({
        page,
      }) =>
        expect(page.getByRole('dialog')).toHaveScreenshot(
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
