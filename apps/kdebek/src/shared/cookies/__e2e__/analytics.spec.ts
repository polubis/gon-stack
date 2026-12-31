import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import {
  seedAcceptedConsent,
  seedDeclinedConsent,
  seedExpiredConsent,
} from '@/__e2e__/cookie-consent';
import { ANALYTICS_SCRIPT, BEACON_URL, stubBeacon } from '@/__e2e__/network';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

// Counting hits per page (rather than racing page.waitForRequest after the
// triggering action) sidesteps the case where the browser fires the request
// before the test gets around to starting the wait.
const beaconRequestCounts = new WeakMap<Page, number>();
const beaconRequestBaselines = new WeakMap<Page, number>();

const commands = {
  'i intercept the analytics beacon': ({ page }) => {
    beaconRequestCounts.set(page, 0);

    return stubBeacon(page, () =>
      beaconRequestCounts.set(page, (beaconRequestCounts.get(page) ?? 0) + 1),
    );
  },
  'im on the home page': ({ page }) => page.goto('/'),
  'i have already accepted all cookies': ({ page }) =>
    seedAcceptedConsent(page),
  'i have an expired cookie consent': ({ page }) => seedExpiredConsent(page),
  'i have declined optional cookies': ({ page }) => seedDeclinedConsent(page),

  'the cookie banner should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:banner')).toBeVisible({ timeout: 8000 }),
  'the cookie reopen trigger should be visible': ({ getByE2e }) =>
    expect(getByE2e('cookies:reopen')).toBeVisible({ timeout: 8000 }),

  'i click customize': ({ getByE2e }) => getByE2e('cookies:customize').click(),
  'i click accept all': ({ getByE2e }) =>
    getByE2e('cookies:accept-all').click(),
  'i click reject all': ({ getByE2e }) =>
    getByE2e('cookies:reject-all').click(),
  'i click the reopen trigger': ({ getByE2e }) =>
    getByE2e('cookies:reopen').click(),
  'i note how many times the beacon was requested': ({ page }) => {
    beaconRequestBaselines.set(page, beaconRequestCounts.get(page) ?? 0);
  },
  'i click save preferences': ({ getByE2e }) =>
    getByE2e('cookies:save-preferences').click(),
  'i toggle the performance category': ({ getByE2e }) =>
    getByE2e('cookies:toggle:performance').click(),

  'the analytics script should be injected': ({ page }) =>
    expect(page.locator(ANALYTICS_SCRIPT)).toHaveCount(1, { timeout: 8000 }),
  'the analytics script should not be injected': ({ page }) =>
    expect(page.locator(ANALYTICS_SCRIPT)).toHaveCount(0),
  'the analytics script should carry the correct beacon config': async ({
    page,
  }) => {
    const script = page.locator(ANALYTICS_SCRIPT);
    await expect(script).toHaveAttribute('src', BEACON_URL);
    await expect(script).toHaveAttribute('type', 'module');
    await expect(script).toHaveAttribute(
      'data-cf-beacon',
      JSON.stringify({ token: '8bd820928ece444fa93244e03e7ac4e6' }),
    );
  },
  'the analytics beacon should have been requested': ({ page }) =>
    expect
      .poll(() => beaconRequestCounts.get(page) ?? 0, { timeout: 5000 })
      .toBeGreaterThan(0),
  'the analytics beacon should not have been requested again': async ({
    page,
  }) => {
    await page.waitForTimeout(1000);
    expect(beaconRequestCounts.get(page) ?? 0).toBe(
      beaconRequestBaselines.get(page),
    );
  },
  'the analytics beacon should not have been requested': async ({ page }) => {
    await page.waitForTimeout(1000);
    expect(beaconRequestCounts.get(page) ?? 0).toBe(0);
  },
} satisfies CommandRegistry<Ctx>;

describe('cloudflare web analytics consent gating', () => {
  test('measures nothing before visitor decides', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i intercept the analytics beacon'],
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['the analytics script should not be injected'],
      ['the analytics beacon should not have been requested'],
    );
  });

  test('starts measuring once visitor accepts all', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i intercept the analytics beacon'],
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click accept all'],
      ['the analytics script should be injected'],
      ['the analytics script should carry the correct beacon config'],
      ['the analytics beacon should have been requested'],
    );
  });

  test('starts measuring after opting in by preferences', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i intercept the analytics beacon'],
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click customize'],
      ['i toggle the performance category'],
      ['i click save preferences'],
      ['the analytics script should be injected'],
      ['the analytics beacon should have been requested'],
    );
  });

  test('measures nothing when only necessary is saved', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i intercept the analytics beacon'],
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click customize'],
      ['i click save preferences'],
      ['the analytics script should not be injected'],
      ['the analytics beacon should not have been requested'],
    );
  });

  test('measures nothing after rejecting all', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i intercept the analytics beacon'],
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click reject all'],
      ['the cookie reopen trigger should be visible'],
      ['the analytics script should not be injected'],
      ['the analytics beacon should not have been requested'],
    );
  });

  test('asks again about consent older than a year', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i intercept the analytics beacon'],
      ['i have an expired cookie consent'],
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['the analytics script should not be injected'],
      ['the analytics beacon should not have been requested'],
    );
  });

  test('stops measuring after consent is withdrawn', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i intercept the analytics beacon'],
      ['im on the home page'],
      ['the cookie banner should be visible'],
      ['i click accept all'],
      ['the analytics script should be injected'],
      ['the analytics beacon should have been requested'],
      ['i note how many times the beacon was requested'],
      ['i click the reopen trigger'],
      ['i toggle the performance category'],
      ['i click save preferences'],
      ['the cookie reopen trigger should be visible'],
      ['the analytics script should not be injected'],
      ['the analytics beacon should not have been requested again'],
    );
  });

  test('keeps measuring returning visitors who agreed', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i intercept the analytics beacon'],
      ['i have already accepted all cookies'],
      ['im on the home page'],
      ['the cookie reopen trigger should be visible'],
      ['the analytics script should be injected'],
      ['the analytics beacon should have been requested'],
    );
  });

  test('leaves returning visitors who declined alone', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i intercept the analytics beacon'],
      ['i have declined optional cookies'],
      ['im on the home page'],
      ['the cookie reopen trigger should be visible'],
      ['the analytics script should not be injected'],
      ['the analytics beacon should not have been requested'],
    );
  });
});
