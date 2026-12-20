import { defineConfig } from '@playwright/test';
import { createPlaywrightConfig } from '@repo/vibe-test';

// Visual baselines need frozen testimonials (live data at build time), so the
// server under test is always built in the `e2e` mode with fixtures.
const port = 4324;
const base = createPlaywrightConfig({
  port,
  webServerCommand: `pnpm build:e2e && pnpm exec wrangler dev --ip 127.0.0.1 --port ${port} --show-interactive-dev-session=false`,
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
