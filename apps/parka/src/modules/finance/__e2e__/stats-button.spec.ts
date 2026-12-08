import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { installBackend } from './fake-backend';

const commands = {
  'i open the finance': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [
        { id: 'cat-1', name: 'Spożywcze', icon: 'cart', color: '#0f7a4f' },
      ],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.finance());
    await page.waitForLoadState('networkidle');
  },
  'i press the statistics button': async ({ getByE2e }) => {
    await getByE2e('ui:stats-open').click();
  },
  'the work in progress modal shows': async ({ getByE2e }) => {
    const dialog = getByE2e('ui:stats-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Work in progress');
  },
  'i close it': async ({ getByE2e }) => {
    await getByE2e('ui:stats-close').click();
  },
  'the modal is gone': async ({ getByE2e }) => {
    await expect(getByE2e('ui:stats-dialog')).toBeHidden();
  },
} satisfies CommandRegistry<Ctx>;

test.describe('statistics button', () => {
  test('opens a work in progress modal', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i press the statistics button'],
      ['the work in progress modal shows'],
      ['i close it'],
      ['the modal is gone'],
    );
  });
});
