import { defineConfig } from '@playwright/test';
import { createPlaywrightConfig } from '@repo/vibe-test';

// Visual baselines need frozen testimonials (live data at build time), so the
// server under test is always built in the `e2e` mode with fixtures.
const base = createPlaywrightConfig({
  port: 4324,
  webServerCommand: (port) =>
    `pnpm build:e2e && pnpm exec astro preview --ignore-lock --host 127.0.0.1 --port ${port}`,
});

export default defineConfig({
  ...base,
  use: {
    ...base.use,
    contextOptions: { reducedMotion: 'reduce' },
  },
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide' },
  },
});
