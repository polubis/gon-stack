import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// A commit hook exports the repository it runs in. Tests create their own
// repositories and must never write into that one.
for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_PREFIX'])
  delete process.env[name];

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@repo\/nitpick\/(.*)$/,
        replacement: `${fileURLToPath(new URL('./src', import.meta.url))}/$1.ts`,
      },
    ],
  },
  test: {
    include: ['src/**/*.test.ts'],
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/**/__tests__/**'],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
});
