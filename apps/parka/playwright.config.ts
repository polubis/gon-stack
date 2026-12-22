import { defineConfig } from '@playwright/test';
import { createPlaywrightConfig } from '@repo/vibe-test';

const base = createPlaywrightConfig({ port: 4325, host: 'localhost' });
const deviceUse = base.projects![0]!.use;

// backend.spec.ts and rest-endpoints.spec.ts drive the real Supabase backend.
// They run in their own project after the fast batch so their page loads do not
// compete with the other specs. Both projects inherit the worker count from
// `@repo/vibe-test`; five runs of this project on every core stayed green.
const REAL_BACKEND_SPECS = [
  '**/__e2e__/backend.spec.ts',
  '**/__e2e__/accounts.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-viewer.spec.ts',
  '**/modules/knowledge/__e2e__/mcp-live-refresh.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-share.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-touch-scroll.spec.ts',
  '**/server/__e2e__/knowledge-exam.spec.ts',
  '**/modules/time/__e2e__/time.spec.ts',
  '**/modules/time/__e2e__/shortcuts.spec.ts',
  '**/modules/time/__e2e__/mcp-live-refresh.spec.ts',
  '**/modules/time/__e2e__/task-history.spec.ts',
  '**/modules/time/__e2e__/custom-statuses.spec.ts',
  '**/modules/access-tokens/__e2e__/access-tokens.spec.ts',
  '**/server/__e2e__/rest-endpoints.spec.ts',
  '**/server/__e2e__/recurring-scope.spec.ts',
  '**/server/__e2e__/recurring-parallel.spec.ts',
  '**/server/__e2e__/token-clock-skew.spec.ts',
];

export default defineConfig({
  ...base,
  retries: 2,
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
