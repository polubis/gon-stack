import { defineConfig } from 'oxlint';
import { react } from '@repo/oxlint-config/react';

export default defineConfig({
  extends: [react],
  ignorePatterns: [
    '.astro/**',
    '.wrangler/**',
    'worker-configuration.d.ts',
    'playwright-report/**',
    'test-results/**',
  ],
});
