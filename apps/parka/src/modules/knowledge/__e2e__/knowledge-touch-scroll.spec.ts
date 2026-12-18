import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { APP_ROUTER } from '@/shared/router/routes';
import { topicPlay } from './locators';

/**
 * Touch scroll in the knowledge module on a phone: the full lesson list
 * opens in a popup ("Pokaż wszystkie"), a lesson opens over it, and the
 * finger must still scroll the lesson text (a popup underneath holds a
 * scroll lock that eats touches outside its own frame).
 */

const EMAIL = `e2e-knowledge-touch-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';
const FIRST = '1. Projects and the finance';

/** Real finger swipe (CDP touch events) from the middle of the box, `dy` < 0 scrolls down. */
const swipe = async (page: Page, x: number, y: number, dy: number) => {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy * at, id: 1 }],
    });
  await touch('touchStart', 0);
  for (let step = 1; step <= 10; step++) await touch('touchMove', step / 10);
  await touch('touchEnd', 1);
  await cdp.detach();
};

const commands = {
  'i register and load the demo course on a phone': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, PASSWORD);
    await ctx.page.goto(APP_ROUTER.knowledge());
    await ctx.getByE2e('knowledge:empty-demo').click();
    await expect(ctx.getByE2e('knowledge:list')).toBeVisible();
    // Sign-up needs the roomy screen (cookie banner); the phone starts after it.
    await ctx.page.setViewportSize({ width: 360, height: 420 });
  },

  'i open the full lesson list': async ({ getByE2e }) => {
    await getByE2e('knowledge:topics-toggle').click();
    await expect(getByE2e('knowledge:topics-dialog')).toBeVisible();
  },

  'i open a lesson from the list': async ({ getByE2e, getByE2ePrefix }) => {
    await topicPlay(getByE2ePrefix, FIRST).last().click();
    await expect(getByE2e('knowledge:reel-viewer')).toBeVisible();
    await expect(getByE2e('knowledge:viewer-status')).toHaveText(
      /^Rolka 1 z \d+$/,
    );
  },

  'my finger scrolls the lesson text down and up': async ({
    page,
    getByE2ePrefix,
  }) => {
    const reel = getByE2ePrefix('knowledge:viewer-reel:');
    await expect(reel).toBeVisible();
    const box = (await reel.boundingBox())!;
    const scrollable = await reel.evaluate(
      (el) => el.scrollHeight > el.clientHeight,
    );
    expect(scrollable, 'the lesson text must overflow the phone screen').toBe(
      true,
    );
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await swipe(page, x, y + 60, -120);
    await expect
      .poll(() => reel.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    const down = await reel.evaluate((el) => el.scrollTop);
    await swipe(page, x, y - 60, 120);
    await expect
      .poll(() => reel.evaluate((el) => el.scrollTop))
      .toBeLessThan(down);
  },
  'i close the lesson and my finger still scrolls the list': async ({
    page,
    getByE2e,
  }) => {
    await page.keyboard.press('Escape');
    await expect(getByE2e('knowledge:reel-viewer')).toBeHidden();
    const dialog = getByE2e('knowledge:topics-dialog');
    await expect(dialog).toBeVisible();
    expect(
      await dialog.evaluate((el) => el.scrollHeight > el.clientHeight),
      'the lesson list must overflow the phone screen',
    ).toBe(true);
    const box = (await dialog.boundingBox())!;
    const x = box.x + box.width / 2;
    await swipe(page, x, box.y + box.height - 30, -(box.height - 60));
    await expect
      .poll(() => dialog.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('knowledge touch scroll', () => {
  test.setTimeout(120_000);
  test.use({
    hasTouch: true,
    isMobile: true,
  });

  test('a learner scrolls a lesson opened from the full list with a finger', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i register and load the demo course on a phone'],
      ['i open the full lesson list'],
      ['i open a lesson from the list'],
      ['my finger scrolls the lesson text down and up'],
      ['i close the lesson and my finger still scrolls the list'],
    );
  });
});
