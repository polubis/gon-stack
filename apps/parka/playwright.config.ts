import { defineConfig } from '@playwright/test';
import { createPlaywrightConfig } from '@repo/vibe-test';

const base = createPlaywrightConfig({ port: 4325, host: 'localhost' });
const deviceUse = base.projects![0]!.use;

// backend.spec.ts and rest-endpoints.spec.ts drive the real Supabase backend.
// They run in their own project after the fast batch so their page loads do not
// compete with the other specs. Both projects inherit the worker count from
// `@repo/vibe-test`.
const REAL_BACKEND_SPECS = [
  '**/__e2e__/backend.spec.ts',
  '**/__e2e__/accounts.spec.ts',
  '**/modules/password-reset/__e2e__/password-reset.spec.ts',
  '**/__e2e__/dictation-field-limits.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-catalog-picking.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-viewer.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-diagrams.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-nested-lists.spec.ts',
  '**/modules/knowledge/__e2e__/mcp-live-refresh.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-share.spec.ts',
  '**/modules/knowledge/__e2e__/knowledge-touch-scroll.spec.ts',
  '**/server/__e2e__/knowledge-exam.spec.ts',
  '**/modules/share-preview/__e2e__/share-progress.spec.ts',
  '**/modules/share-preview/__e2e__/share-rating.spec.ts',
  '**/modules/time/__e2e__/time.spec.ts',
  '**/modules/time/__e2e__/shortcuts.spec.ts',
  '**/modules/time/__e2e__/mcp-live-refresh.spec.ts',
  '**/modules/time/__e2e__/task-history.spec.ts',
  '**/modules/time/__e2e__/custom-statuses.spec.ts',
  '**/modules/access-tokens/__e2e__/access-tokens.spec.ts',
  '**/server/__e2e__/rest-endpoints.spec.ts',
  '**/server/__e2e__/recurring-scope.spec.ts',
  '**/server/__e2e__/recurring-parallel.spec.ts',
  '**/server/__e2e__/knowledge-parallel-create.spec.ts',
  '**/server/__e2e__/token-clock-skew.spec.ts',
  '**/server/__e2e__/data-export-pdf.spec.ts',
  '**/server/__e2e__/time-metadata.spec.ts',
];

// One worker per core shares those cores with the preview server and Supabase,
// and the long journeys here (two accounts, dozens of page loads) then need the
// whole default 30 s with no extra load at all, so they failed on any busier
// machine. Requests stay fast meanwhile: the budget is what runs out, not the
// server.
const REAL_BACKEND_TIMEOUT_MS = 90_000;

// The first assertion after a `goto` of an `/app/*` page also waits for the app
// to boot: the chunks, the session check, then the view. That is well under 2 s
// on an idle machine and can pass Playwright's 5 s default on a busy one.
const EXPECT_TIMEOUT_MS = 15_000;

export default defineConfig({
  ...base,
  expect: { timeout: EXPECT_TIMEOUT_MS },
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
      timeout: REAL_BACKEND_TIMEOUT_MS,
      dependencies: ['chromium'],
    },
  ],
});
