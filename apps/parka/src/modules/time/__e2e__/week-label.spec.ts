import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';

/** The longest week label: it crosses a month and a year. */
const WEEK = '/app/time/week/?date=2026-12-28';

const commands = {
  'i open a week across two years': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(WEEK);
  },
  'the whole week range is shown': async ({ getByE2e }) => {
    const label = getByE2e('period-control:label');
    await expect(label).toHaveText('pon. 28 gru 2026 – niedz. 3 sty 2027');
    await expect
      .poll(() => label.evaluate((el) => el.scrollWidth - el.clientWidth))
      .toBeLessThanOrEqual(0);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('at 1280 px', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the week label is not cut', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open a week across two years'],
      ['the whole week range is shown'],
    );
  });
});
