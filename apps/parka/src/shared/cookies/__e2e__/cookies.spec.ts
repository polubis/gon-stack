import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';

const STORAGE_KEY = 'parka:cookie-consent';

type Stored = { version: number; preferences: Record<string, boolean> };

const readStored = (page: Ctx['page']) =>
  page.evaluate(
    (key) => JSON.parse(window.localStorage.getItem(key) ?? 'null') as Stored,
    STORAGE_KEY,
  );

const commands = {
  'im on the landing page': async ({ page }: Ctx) => {
    await page.goto('/');
  },
  'i have already accepted all cookies': async ({ page }: Ctx) => {
    await page.addInitScript((key) => {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          version: 2,
          preferences: {
            necessary: true,
            performance: true,
            functional: true,
            marketing: true,
          },
          updatedAt: new Date().toISOString(),
        }),
      );
    }, STORAGE_KEY);
  },
  'the cookie banner should be visible': ({ getByE2e }: Ctx) =>
    expect(getByE2e('cookies:banner')).toBeVisible(),
  'the cookie banner should be hidden': ({ getByE2e }: Ctx) =>
    expect(getByE2e('cookies:banner')).toBeHidden(),
  'the policy link should point to the privacy policy page': ({
    getByE2e,
  }: Ctx) =>
    expect(getByE2e('cookies:policy-link')).toHaveAttribute(
      'href',
      /privacy-policy/,
    ),
  'the preferences dialog should be visible': ({ getByE2e }: Ctx) =>
    expect(getByE2e('cookies:preferences')).toBeVisible(),
  'the preferences dialog should be hidden': ({ getByE2e }: Ctx) =>
    expect(getByE2e('cookies:preferences')).toBeHidden(),
  'the reopen trigger should be visible': ({ getByE2e }: Ctx) =>
    expect(getByE2e('cookies:reopen')).toBeVisible(),
  'the reopen trigger should be hidden': ({ getByE2e }: Ctx) =>
    expect(getByE2e('cookies:reopen')).toBeHidden(),
  'the saved toast should be visible': ({ getByE2e }: Ctx) =>
    expect(getByE2e('cookies:saved-toast')).toBeVisible(),
  'i click manage preferences': ({ getByE2e }: Ctx) =>
    getByE2e('cookies:manage-preferences').click(),
  'i click accept all': ({ getByE2e }: Ctx) =>
    getByE2e('cookies:accept-all').click(),
  'i click reject optional': ({ getByE2e }: Ctx) =>
    getByE2e('cookies:reject-optional').click(),
  'i click save preferences': ({ getByE2e }: Ctx) =>
    getByE2e('cookies:save-preferences').click(),
  'i click dismiss': ({ getByE2e }: Ctx) => getByE2e('cookies:dismiss').click(),
  'i click close': ({ getByE2e }: Ctx) => getByE2e('cookies:close').click(),
  'i click the reopen trigger': ({ getByE2e }: Ctx) =>
    getByE2e('cookies:reopen').click(),
  'i toggle the analytics category': ({ page }: Ctx) =>
    page.getByRole('switch', { name: 'Analytics' }).click(),
  'the analytics category should be on': ({ page }: Ctx) =>
    expect(page.getByRole('switch', { name: 'Analytics' })).toBeChecked(),
  'the analytics category should be off': ({ page }: Ctx) =>
    expect(page.getByRole('switch', { name: 'Analytics' })).not.toBeChecked(),
  'the essential category should be always active': ({ page }: Ctx) =>
    expect(page.getByRole('switch', { name: 'Essential' })).toHaveCount(0),
  'only essential cookies should be stored': async ({ page }: Ctx) => {
    const stored = await readStored(page);
    expect(stored.preferences).toEqual({
      necessary: true,
      performance: false,
      functional: false,
      marketing: false,
    });
  },
  'every category should be stored as granted': async ({ page }: Ctx) => {
    const stored = await readStored(page);
    expect(Object.values(stored.preferences).every(Boolean)).toBe(true);
  },
  'only analytics should be stored as granted': async ({ page }: Ctx) => {
    const stored = await readStored(page);
    expect(stored.preferences).toEqual({
      necessary: true,
      performance: true,
      functional: false,
      marketing: false,
    });
  },
  'nothing should be stored': async ({ page }: Ctx) => {
    expect(await readStored(page)).toBeNull();
  },
  'i reload the page': ({ page }: Ctx) => page.reload(),
} satisfies CommandRegistry<Ctx>;

const { describe } = test;

describe('cookies consent', () => {
  test('shows the banner with a privacy policy link on first visit', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the landing page'],
      ['the cookie banner should be visible'],
      ['the policy link should point to the privacy policy page'],
      ['the reopen trigger should be hidden'],
    );
  });

  test('accepts every category in one click and offers the reopen trigger', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the landing page'],
      ['i click accept all'],
      ['the cookie banner should be hidden'],
      ['the saved toast should be visible'],
      ['the reopen trigger should be visible'],
      ['every category should be stored as granted'],
    );
  });

  test('rejects optional categories in one click', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the landing page'],
      ['i click reject optional'],
      ['the cookie banner should be hidden'],
      ['the reopen trigger should be visible'],
      ['only essential cookies should be stored'],
    );
  });

  test('saves only the categories picked in preferences', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the landing page'],
      ['i click manage preferences'],
      ['the preferences dialog should be visible'],
      ['the essential category should be always active'],
      ['the analytics category should be off'],
      ['i toggle the analytics category'],
      ['the analytics category should be on'],
      ['i click save preferences'],
      ['the preferences dialog should be hidden'],
      ['only analytics should be stored as granted'],
    );
  });

  test('closes preferences without consenting and keeps nothing stored', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the landing page'],
      ['i click manage preferences'],
      ['the preferences dialog should be visible'],
      ['i click close'],
      ['the preferences dialog should be hidden'],
      ['nothing should be stored'],
    );
  });

  test('dismisses the banner without storing a decision', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the landing page'],
      ['i click dismiss'],
      ['the cookie banner should be hidden'],
      ['nothing should be stored'],
      ['the reopen trigger should be hidden'],
    );
  });

  test('remembers the decision after a reload', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the landing page'],
      ['i click reject optional'],
      ['i reload the page'],
      ['the reopen trigger should be visible'],
      ['the cookie banner should be hidden'],
    );
  });

  test('skips the banner when consent was already given', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already accepted all cookies'],
      ['im on the landing page'],
      ['the reopen trigger should be visible'],
      ['the cookie banner should be hidden'],
    );
  });

  test('reopens preferences from the trigger with the stored choice', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already accepted all cookies'],
      ['im on the landing page'],
      ['i click the reopen trigger'],
      ['the preferences dialog should be visible'],
      ['the analytics category should be on'],
      ['i toggle the analytics category'],
      ['i click save preferences'],
      ['the preferences dialog should be hidden'],
      ['the reopen trigger should be visible'],
    );
  });
});
