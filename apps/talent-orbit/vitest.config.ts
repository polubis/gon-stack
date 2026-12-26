import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    // Hang guard, not a speed check. These tests are pure CPU work (jsdom role
    // queries, pointer checks) that takes well under 1 s alone and passes the
    // 5 s default when every workspace's tests share the cores.
    testTimeout: 30_000,
    maxWorkers: 2,
    exclude: ['**/__e2e__/**'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
});
