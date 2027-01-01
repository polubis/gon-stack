import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';

/** The longest week label: it crosses a month and a year. */
const WEEK = '/app/time/week/?date=2026-12-28';

const RANGE = 'pon. 28 gru 2026 – niedz. 3 sty 2027';

const hidden = (el: Element) => ({
  x: Math.max(0, el.scrollWidth - el.clientWidth),
  y: Math.max(0, el.scrollHeight - el.clientHeight),
});

const animations = (el: Element) =>
  el.firstElementChild!.getAnimations().length;

const playState = (el: Element) =>
  getComputedStyle(el.firstElementChild!).animationPlayState;

/** Which ends of the text are inside its box at a point of one pass. */
const edgesAt = (el: Element, point: number) => {
  const [pan] = el.firstElementChild!.getAnimations();
  pan!.pause();
  pan!.currentTime = Number(pan!.effect!.getTiming().duration) * point * 0.999;
  const box = el.getBoundingClientRect();
  const text = el.firstElementChild!.getBoundingClientRect();
  pan!.play();
  return { start: text.left >= box.left - 1, end: text.right <= box.right + 1 };
};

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
    await expect(label).toHaveText(RANGE);
    await expect.poll(() => label.evaluate(hidden)).toEqual({ x: 0, y: 0 });
    expect(await label.evaluate(animations)).toBe(0);
  },
  'the range stays on one line': async ({ getByE2e }) => {
    const label = getByE2e('period-control:label');
    await expect(label).toHaveText(RANGE);
    const lines = await label.evaluate(
      (el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
    );
    expect(Math.round(lines)).toBe(1);
  },
  'the range pans from its start to its end': async ({ getByE2e }) => {
    const label = getByE2e('period-control:label');
    await expect.poll(() => label.evaluate(animations)).toBe(1);
    // Seek instead of waiting out the slow pass.
    expect(await label.evaluate(edgesAt, 0)).toMatchObject({ start: true });
    expect(await label.evaluate(edgesAt, 1)).toMatchObject({ end: true });
  },
  'the pan pauses while i point at it': async ({ page, getByE2e }) => {
    const label = getByE2e('period-control:label');
    await getByE2e('period-control:value').hover();
    await expect.poll(() => label.evaluate(playState)).toBe('paused');
    await page.mouse.move(0, 0);
    await expect.poll(() => label.evaluate(playState)).toBe('running');
  },
  'the pan pauses while it has keyboard focus': async ({ page, getByE2e }) => {
    const label = getByE2e('period-control:label');
    await getByE2e('period-control:prev').focus();
    await page.keyboard.press('Tab');
    await expect(getByE2e('period-control:value')).toBeFocused();
    await expect.poll(() => label.evaluate(playState)).toBe('paused');
  },
  'nothing moves and i can scroll to the end of the range': async ({
    getByE2e,
  }) => {
    const label = getByE2e('period-control:label');
    await expect(label).toHaveText(RANGE);
    expect(await label.evaluate(animations)).toBe(0);
    await label.evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
    await expect
      .poll(() =>
        label.evaluate(
          (el) =>
            el.firstElementChild!.getBoundingClientRect().right -
            el.getBoundingClientRect().right,
        ),
      )
      .toBeLessThanOrEqual(1);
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

for (const width of [320, 375, 480]) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test.describe('with motion', () => {
      test.use({ contextOptions: { reducedMotion: 'no-preference' } });

      test('the long week range pans on one line', async ({ e2e }) => {
        await interpreter(commands, e2e)(
          ['i open a week across two years'],
          ['the range stays on one line'],
          ['the range pans from its start to its end'],
          ['the pan pauses while i point at it'],
          ['the pan pauses while it has keyboard focus'],
        );
      });
    });

    test('with reduced motion the range is scrolled by hand', async ({
      e2e,
    }) => {
      await interpreter(commands, e2e)(
        ['i open a week across two years'],
        ['the range stays on one line'],
        ['nothing moves and i can scroll to the end of the range'],
      );
    });
  });
}
