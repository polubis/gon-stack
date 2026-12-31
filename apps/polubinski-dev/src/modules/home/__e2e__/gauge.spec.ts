import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the home page': async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  },
  'the completeness gauge mid rise should match': async (
    { page },
    snapshot: string,
  ) => {
    const gauge = page
      .getByRole('listitem')
      .filter({ hasText: 'Kompletność' })
      .locator('svg');
    await gauge.scrollIntoViewIfNeeded();
    // The rise is over by now: run it again and hold it a fifth of the way up,
    // where a distorted corner is the easiest to see.
    await gauge.evaluate((svg) => {
      const bar = svg.querySelector<SVGElement>('.gauge-rise')!;
      bar.style.animation = 'none';
      bar.getBoundingClientRect();
      bar.style.animation = '';
      for (const animation of bar.getAnimations()) {
        animation.pause();
        animation.currentTime = 400;
      }
      // A paused animation is drawn on its own layer, with edges that differ
      // between runs: keep the frame as plain style instead.
      const { transform } = getComputedStyle(bar);
      bar.style.animation = 'none';
      bar.style.transform = transform;
      (svg as SVGElement).style.animation = 'none';
    });
    await expect(gauge).toHaveScreenshot(snapshot);
  },
} satisfies CommandRegistry<Ctx>;

describe('quality gauges', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('visitor sees round corners while the bar rises', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['the completeness gauge mid rise should match', 'gauge-mid-rise.png'],
    );
  });
});
