import { react } from '@repo/oxlint-config/react';
import { defineConfig } from 'oxlint';

export default defineConfig({
  ...react,
  // e2e specs must reach elements through the type-safe `getByE2e` /
  // `getByE2ePrefix` fixtures (see decisions/20260914-000000-none-parka-migrate-e2e-ids-per-module.md).
  overrides: [
    ...react.overrides,
    {
      files: ['src/**/__e2e__/**/*.ts'],
      excludeFiles: ['src/__e2e__/test.ts'],
      rules: { 'repo/no-test-id-locator': 'error' },
    },
  ],
});
