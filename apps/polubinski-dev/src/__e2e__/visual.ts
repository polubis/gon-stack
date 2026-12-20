import type { Page } from '@playwright/test';

export const viewports = {
  mobile: { width: 320, height: 568 },
  tablet: { width: 768, height: 1024 },
  laptop: { width: 1280, height: 800 },
  desktop: { width: 1920, height: 1080 },
};

// setFixedTime (not pauseAt) - pauseAt installs fake timers that also
// intercept requestIdleCallback, so the cookie dialog reveal would only fire
// whenever the browser happens to hit real idle (flaky). Frames and intervals are
// stopped separately (articles carousel autoscroll, testimonial rotation):
// the fixed clock does not pause them.
export const freezeTime = async (page: Page) => {
  await page.clock.setFixedTime(new Date());
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
    // The meeting section rotates testimonials on a setInterval.
    window.setInterval = (() => 0) as unknown as typeof window.setInterval;
  });
};

// The hero scatters stars with Math.random(); a seeded generator (mulberry32)
// makes the sky identical on every run. Must run before the page scripts.
export const seedRandomness = (page: Page) =>
  page.addInitScript(() => {
    let state = 0x2f6e2b1;
    Math.random = () => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });

// Jumps CSS animations to their end state, kills transitions and smooth scroll.
export const stabilizeVisuals = async (page: Page) => {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        animation-iteration-count: 1 !important;
        animation-fill-mode: forwards !important;
        transition: none !important;
        scroll-behavior: auto !important;
        caret-color: transparent !important;
      }
    `,
  });
  // SMIL <animate> (the quality gauges) ignores CSS: seek past its end, stop.
  await page.evaluate(() =>
    document.querySelectorAll('svg').forEach((svg) => {
      svg.setCurrentTime(60);
      svg.pauseAnimations();
    }),
  );
};

// decode() (unlike the load event) guarantees the browser has actually
// rasterized the image. aria-hidden filters out inactive carousel slides.
// page.waitForTimeout (not a page-side setTimeout) is the safety cap, since
// page.clock also fakes any in-page setTimeout.
export const imagesDecoded = (page: Page) =>
  Promise.race([
    page.evaluate(() =>
      Promise.all(
        Array.from(document.images)
          .filter((img) => img.getAttribute('aria-hidden') !== 'true')
          .map((img) => img.decode().catch(() => undefined)),
      ),
    ),
    page.waitForTimeout(8000),
  ]);
