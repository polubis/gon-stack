import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { APP_ROUTER } from '@/shared/router/routes';
import { topicMore, topicPlay, topicReels } from './locators';

/**
 * Nested lists in the built app: hierarchy is indented and a reel with very
 * deep nesting still fits a small phone.
 */

const EMAIL = `e2e-lists-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';
const FIRST = '1. Projects and the finance';

const DEPTH = 8;
const REEL = Array.from(
  { length: DEPTH },
  (_, at) =>
    `${'   '.repeat(at)}${at % 2 ? '1.' : '-'} Level ${at + 1} of a list with a sentence that has to wrap`,
).join('\n');

const items = ({ getByE2e }: Ctx) =>
  getByE2e('knowledge:viewer-stage').getByRole('listitem');

const commands = {
  'i write a deeply nested list into the first reel of a lesson': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await topicMore(getByE2ePrefix, FIRST).click();
    await topicReels(getByE2ePrefix).click();
    await getByE2ePrefix('knowledge:reel-body:').first().fill(REEL);
    const sent = page.waitForResponse((r) => r.request().method() === 'PUT');
    await getByE2e('knowledge:reels-save').click();
    expect((await sent).ok()).toBe(true);
    await expect(getByE2e('knowledge:reels-dialog')).toBeHidden();
    await topicPlay(getByE2ePrefix, FIRST).click();
  },

  'the nested list is readable on a small phone': async (ctx) => {
    await ctx.page.setViewportSize({ width: 320, height: 640 });
    await expect(items(ctx)).toHaveCount(DEPTH);
    const stage = (await ctx.getByE2e('knowledge:viewer-stage').boundingBox())!;
    const boxes = [];
    for (const item of await items(ctx).all())
      boxes.push((await item.boundingBox())!);
    expect(boxes[1]!.x).toBeGreaterThan(boxes[0]!.x);
    expect(boxes[2]!.x).toBeGreaterThan(boxes[1]!.x);
    for (const box of boxes) {
      expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
      // At least half the screen is left for the text of the deepest item.
      expect(box.width).toBeGreaterThan(160);
    }
    // The slide clips sideways, so an overflow shows only in its scroll width.
    expect(
      await ctx
        .getByE2ePrefix('knowledge:viewer-reel:')
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(0);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('knowledge nested lists', () => {
  test.setTimeout(120_000);

  test('a learner reads a nested list on a phone', async ({ e2e }) => {
    await registerAndConfirm(e2e, EMAIL, PASSWORD);
    await e2e.page.goto(APP_ROUTER.knowledge());
    await e2e.getByE2e('knowledge:empty-demo').click();
    await interpreter(commands, e2e)(
      ['i write a deeply nested list into the first reel of a lesson'],
      ['the nested list is readable on a small phone'],
    );
  });
});
