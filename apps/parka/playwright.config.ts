import { defineConfig } from '@playwright/test';
import { createPlaywrightConfig } from '@repo/vibe-test';

const base = createPlaywrightConfig({ port: 4325, host: 'localhost' });
const deviceUse = base.projects![0]!.use;

// backend.spec.ts and rest-endpoints.spec.ts drive the real Supabase backend
// through the single wrangler dev process; running them concurrently with the
// other 29 (mostly local-mode) specs starves their page loads and flakes.
// Isolating them into a project that runs after the fast batch removes the
// contention instead of loosening timeouts. More workers starve the one wrangler
// process, so the `test:e2e` script runs the fast project on every core and this
// one on the 2 workers set here. Each test registers its own account, so they
// run in parallel.
const REAL_BACKEND_SPECS = [
  '**/__e2e__/backend.spec.ts',
  '**/__e2e__/accounts.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-viewer.spec.ts',
  '**/modules/knowledge/__e2e__/mcp-live-refresh.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-share.spec.ts',
  '**/server/__e2e__/knowledge-exam.spec.ts',
  '**/modules/time/__e2e__/time.spec.ts',
  '**/modules/time/__e2e__/shortcuts.spec.ts',
  '**/modules/time/__e2e__/mcp-live-refresh.spec.ts',
  '**/modules/time/__e2e__/task-history.spec.ts',
  '**/modules/time/__e2e__/custom-statuses.spec.ts',
  '**/modules/access-tokens/__e2e__/access-tokens.spec.ts',
  '**/server/__e2e__/rest-endpoints.spec.ts',
  '**/server/__e2e__/recurring-scope.spec.ts',
  '**/server/__e2e__/token-clock-skew.spec.ts',
];

export default defineConfig({
  ...base,
  workers: 2,
  use: {
    ...base.use,
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'chromium', use: deviceUse, testIgnore: REAL_BACKEND_SPECS },
    {
      name: 'chromium-real-backend',
      use: deviceUse,
      testMatch: REAL_BACKEND_SPECS,
      dependencies: ['chromium'],
    },
  ],
});
