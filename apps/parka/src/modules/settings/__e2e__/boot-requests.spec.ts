import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';

const asked: string[] = [];

const times = (path: string) => asked.filter((p) => p === path).length;

const commands = {
  'i open the settings': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    page.on('request', (request) =>
      asked.push(new URL(request.url()).pathname),
    );
    await page.goto(APP_ROUTER.settings());
  },
  'the settings are shown': async ({ page, getByE2e }) => {
    await expect(getByE2e('settings:appearance')).toBeVisible();
    await page.waitForLoadState('networkidle');
  },
  'the settings and the picture were each asked for once': async () => {
    expect(times(API_ROUTER.settings())).toBe(1);
    expect(times(API_ROUTER.avatar())).toBe(1);
  },
  'i leave the settings and come straight back': async ({ page, getByE2e }) => {
    await page
      .getByRole('navigation', { name: 'Nawigacja główna' })
      .locator('visible=true')
      .getByRole('link', { name: 'Finanse' })
      .click();
    await expect(getByE2e('settings:appearance')).toHaveCount(0);
    await page.goBack();
  },
  'the settings and the picture were asked for again': async () => {
    await expect.poll(() => times(API_ROUTER.settings())).toBe(2);
    await expect.poll(() => times(API_ROUTER.avatar())).toBe(2);
  },
} satisfies CommandRegistry<Ctx>;

test('booting the settings asks for each thing once', async ({ e2e }) => {
  asked.length = 0;
  await interpreter(commands, e2e)(
    ['i open the settings'],
    ['the settings are shown'],
    ['the settings and the picture were each asked for once'],
  );
});

test('coming back to the settings reads them afresh', async ({ e2e }) => {
  asked.length = 0;
  await interpreter(commands, e2e)(
    ['i open the settings'],
    ['the settings are shown'],
    ['i leave the settings and come straight back'],
    ['the settings are shown'],
    ['the settings and the picture were asked for again'],
  );
});
