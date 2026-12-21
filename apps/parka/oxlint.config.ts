import { defineConfig } from 'oxlint';
import { react } from '@repo/oxlint-config/react';

export default defineConfig({
  extends: [react],
  jsPlugins: [{ name: 'repo', specifier: '@repo/oxlint-config/plugins/repo' }],
  ignorePatterns: [
    '.astro/**',
    '.wrangler/**',
    'worker-configuration.d.ts',
    'playwright-report/**',
    'test-results/**',
  ],
  overrides: [
    {
      // e2e specs must reach elements through the type-safe `getByE2e` /
      // `getByE2ePrefix` fixtures (see decisions/20260914-000000-none-parka-migrate-e2e-ids-per-module.md).
      files: ['src/**/__e2e__/**/*.ts'],
      rules: { 'repo/no-get-by-test-id': 'error' },
    },
    {
      files: ['src/__e2e__/test.ts'],
      rules: { 'repo/no-get-by-test-id': 'off' },
    },
  ],
});
