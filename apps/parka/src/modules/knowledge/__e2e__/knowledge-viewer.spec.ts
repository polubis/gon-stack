import { expect, type Locator, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { footerLeaksOutOfCard } from '@/__e2e__/card-corners';
import { APP_ROUTER } from '@/shared/router/routes';
import {
  reelMedia,
  reelUpload,
  topicPlay,
  topicReels,
  topicReset,
  topicRow,
  topicMore,
} from './locators';

/**
 * Knowledge against the real Supabase backend: the demo course loads, a
 * lesson opens in the full-screen viewer, reels are swiped with a real
 * pointer drag, swiping down moves to the next lesson,  and a picture
 * uploaded in the editor shows up in the reel.
 */

const EMAIL = `e2e-knowledge-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';
const FIRST = '1. Projects and the finance';
const SECOND = '2. Postgres tables and SQL';

/** 1x1 PNG. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/** Touch-like pointer drag from the middle of `box` (swipe is touch/pen only). */
const drag = async (_page: Page, box: Locator, dx: number, dy: number) => {
  await box.evaluate(
    (el, [mx, my]) => {
      const rect = el.getBoundingClientRect();
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      const fire = (type: string, at: number) =>
        el.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            pointerId: 7,
            pointerType: 'touch',
            isPrimary: true,
            button: 0,
            clientX: x + mx! * at,
            clientY: y + my! * at,
          }),
        );
      fire('pointerdown', 0);
      fire('pointermove', 0.5);
      fire('pointermove', 1);
      fire('pointerup', 1);
    },
    [dx, dy],
  );
};

const commands = {
  'i register and load the demo course': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, PASSWORD);
    await ctx.page.goto(APP_ROUTER.knowledge());
    await ctx.getByE2e('knowledge:empty-demo').click();
    await expect(ctx.getByE2e('knowledge:list')).toBeVisible();
  },

  'i see the summary and the lessons': async ({ getByE2e, getByE2ePrefix }) => {
    await expect(getByE2e('knowledge:summary')).toBeVisible();
    await expect(getByE2e('knowledge:catalog-picker')).toBeVisible();
    await expect(topicRow(getByE2ePrefix, FIRST)).toBeVisible();
  },

  'i see the statistics of the catalog': async ({ getByE2e }) => {
    await expect(getByE2e('knowledge:stats')).toBeVisible();
    await expect(getByE2e('knowledge:stats-status')).toBeVisible();
    await expect(getByE2e('knowledge:stats-activity')).toBeVisible();
    await expect(getByE2e('knowledge:stats-details')).toBeVisible();
  },

  'the topics footer stays inside the card corners on a phone': async ({
    page,
    getByE2e,
  }) => {
    const desktop = page.viewportSize()!;
    await page.setViewportSize({ width: 390, height: 844 });
    const toggle = getByE2e('knowledge:topics-toggle');
    await expect(toggle).toBeVisible();
    await expect.poll(() => footerLeaksOutOfCard(toggle)).toBe(false);
    await page.setViewportSize(desktop);
  },

  'i open the first lesson': async ({ getByE2e, getByE2ePrefix }) => {
    await topicPlay(getByE2ePrefix, FIRST).click();
    await expect(getByE2e('knowledge:reel-viewer')).toBeVisible();
    await expect(getByE2e('knowledge:viewer-status')).toHaveText(
      /^Rolka 1 z \d+$/,
    );
  },

  'i swipe left and right between reels': async ({ page, getByE2e }) => {
    const stage = getByE2e('knowledge:viewer-stage');
    await drag(page, stage, -200, 0);
    await expect(getByE2e('knowledge:viewer-status')).toHaveText(
      /^Rolka 2 z \d+$/,
    );
    await drag(page, stage, 200, 0);
    await expect(getByE2e('knowledge:viewer-status')).toHaveText(
      /^Rolka 1 z \d+$/,
    );
  },

  'i mark the reel as read only by the toggle': async ({ getByE2e }) => {
    const toggle = getByE2e('knowledge:viewer-done');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  },

  'i jump to a reel from the picker and it closes': async ({
    getByE2e,
    getByE2ePrefix,
  }) => {
    const status = getByE2e('knowledge:viewer-status');
    await getByE2e('knowledge:viewer-jump').click();
    await expect(getByE2e('knowledge:reel-jump')).toBeVisible();
    await getByE2ePrefix('knowledge:reel-jump-item:').nth(2).click();
    await expect(getByE2e('knowledge:reel-jump')).toBeHidden();
    await expect(status).toHaveText(/^Rolka 3 z \d+$/);
    await getByE2e('knowledge:viewer-jump').click();
    await getByE2ePrefix('knowledge:reel-jump-item:').first().click();
    await expect(status).toHaveText(/^Rolka 1 z \d+$/);
  },

  'i open the next lesson from the end screen': async ({ page, getByE2e }) => {
    const status = getByE2e('knowledge:viewer-status');
    for (let i = 0; i < 20; i++) {
      if ((await status.textContent()) === 'Lekcja ukończona') break;
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(80);
    }
    await expect(getByE2e('knowledge:viewer-complete')).toBeVisible();
    await drag(page, getByE2e('knowledge:viewer-stage'), 0, 200);
    await expect(getByE2e('knowledge:viewer-title')).not.toHaveText(SECOND);
    await getByE2e('knowledge:viewer-next-lesson-cta').click();
    await expect(getByE2e('knowledge:viewer-title')).toHaveText(SECOND);
    await expect(status).toHaveText(/^Rolka 1 z \d+$/);
  },

  'i mark all reels of the lesson read from its last reel': async ({
    getByE2e,
    getByE2ePrefix,
  }) => {
    await getByE2e('knowledge:viewer-jump').click();
    await getByE2ePrefix('knowledge:reel-jump-item:').last().click();
    await getByE2e('knowledge:viewer-complete-all').click();
    await expect(getByE2e('knowledge:viewer-complete')).toHaveText(
      /: (\d+) z \1 rolek\./,
    );
    await expect(getByE2e('knowledge:viewer-complete-all')).toBeHidden();
  },

  'the second lesson stays fully read after a reload': async ({
    page,
    getByE2ePrefix,
  }) => {
    await page.reload();
    await expect(
      topicRow(getByE2ePrefix, SECOND).getByText(/^(\d+)\/\1 rolek$/),
    ).toBeVisible();
  },

  'i close the viewer': async ({ page, getByE2e }) => {
    await page.keyboard.press('Escape');
    await expect(getByE2e('knowledge:reel-viewer')).toBeHidden();
  },

  'i reset the progress of the first lesson': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    const row = topicRow(getByE2ePrefix, FIRST);
    await expect(row.getByText(/^[1-9]\d*\/\d+ rolek$/)).toBeVisible();
    await topicMore(getByE2ePrefix, FIRST).click();
    await topicReset(getByE2ePrefix).click();
    await getByE2e('knowledge:delete-confirm').click();
    await expect(row.getByText(/^0\/\d+ rolek$/)).toBeVisible();
    await topicMore(getByE2ePrefix, FIRST).click();
    await expect(topicReset(getByE2ePrefix)).toBeHidden();
    await page.keyboard.press('Escape');
    // The success toast must be gone before the next step reaches for the filters.
    await expect(getByE2e('knowledge:toast')).toBeHidden({ timeout: 15_000 });
  },

  'i filter the lessons by a phrase': async ({ getByE2e, getByE2ePrefix }) => {
    await getByE2e('knowledge:filters-open').click();
    await getByE2e('knowledge:filter-query').fill('Row Level');
    await getByE2e('knowledge:filters-apply').click();
    await expect(getByE2ePrefix('knowledge:topic:')).toHaveCount(1);
  },

  'i upload a picture to a reel and see it in the viewer': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await getByE2e('knowledge:filters-open').click();
    await getByE2e('knowledge:filters-clear').click();
    await getByE2e('knowledge:filters-apply').click();
    await topicMore(getByE2ePrefix, FIRST).click();
    await topicReels(getByE2ePrefix).click();
    await expect(getByE2e('knowledge:reels-dialog')).toBeVisible();
    const sent = page.waitForResponse(
      (r) => r.url().includes('/media/') && r.request().method() === 'POST',
    );
    await reelUpload(getByE2ePrefix).setInputFiles({
      name: 'diagram.png',
      mimeType: 'image/png',
      buffer: PNG,
    });
    expect((await sent).status()).toBe(201);
    await expect(reelMedia(getByE2ePrefix).getByRole('img')).toBeVisible();
    await page.keyboard.press('Escape');
    await topicPlay(getByE2ePrefix, FIRST).click();
    await expect(
      getByE2e('knowledge:viewer-stage').getByRole('img', {
        name: 'Ilustracja do rolki 1',
      }),
    ).toBeVisible();
  },

  'i edit a reel and save it with the footer button': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await page.keyboard.press('Escape');
    await expect(getByE2e('knowledge:reel-viewer')).toBeHidden();
    await expect(getByE2e('knowledge:toast')).toBeHidden({ timeout: 15_000 });
    await topicMore(getByE2ePrefix, FIRST).click();
    await topicReels(getByE2ePrefix).click();
    const save = getByE2e('knowledge:reels-save');
    await expect(save).toBeDisabled();
    await getByE2ePrefix('knowledge:reel-body:').first().fill('Edited by e2e');
    await expect(save).toBeEnabled();
    const sent = page.waitForResponse((r) => r.request().method() === 'PUT');
    await save.click();
    expect((await sent).ok()).toBe(true);
    await expect(getByE2e('knowledge:reels-dialog')).toBeHidden();
    await expect(getByE2e('knowledge:toast')).toBeHidden({ timeout: 15_000 });
    await topicMore(getByE2ePrefix, FIRST).click();
    await topicReels(getByE2ePrefix).click();
  },

  'i put a mermaid chart in a reel and see it drawn in the viewer': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await getByE2ePrefix('knowledge:reel-body:')
      .first()
      .fill(
        '## Przepływ\n\n```mermaid\nflowchart LR\n  A[Rolka] --> B{Wykres}\n  B -->|tak| C[Rysuje się]\n  B -->|nie| D[Kod]\n```',
      );
    const sent = page.waitForResponse((r) => r.request().method() === 'PUT');
    await getByE2e('knowledge:reels-save').click();
    expect((await sent).ok()).toBe(true);
    await expect(getByE2e('knowledge:reels-dialog')).toBeHidden();
    await topicPlay(getByE2ePrefix, FIRST).click();
    const diagram = getByE2e('knowledge:viewer-stage').getByRole('img', {
      name: 'Diagram Mermaid',
    });
    await expect(diagram).toBeVisible();
    await diagram.scrollIntoViewIfNeeded();
    await expect(diagram).toBeInViewport();
  },
} satisfies CommandRegistry<Ctx>;

test.describe('knowledge viewer', () => {
  test.setTimeout(120_000);

  test('a learner swipes through a lesson, moves on to the next one and adds a picture', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i register and load the demo course'],
      ['i see the summary and the lessons'],
      ['i see the statistics of the catalog'],
      ['the topics footer stays inside the card corners on a phone'],
      ['i open the first lesson'],
      ['i swipe left and right between reels'],
      ['i mark the reel as read only by the toggle'],
      ['i jump to a reel from the picker and it closes'],
      ['i open the next lesson from the end screen'],
      ['i mark all reels of the lesson read from its last reel'],
      ['i close the viewer'],
      ['the second lesson stays fully read after a reload'],
      ['i reset the progress of the first lesson'],
      ['i filter the lessons by a phrase'],
      ['i upload a picture to a reel and see it in the viewer'],
      ['i edit a reel and save it with the footer button'],
      ['i put a mermaid chart in a reel and see it drawn in the viewer'],
    );
  });
});
