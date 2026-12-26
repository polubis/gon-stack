import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    // Hang guard, not a speed check. These user journeys pass the 5 s default
    // only when every workspace's tests share the cores.
    testTimeout: 30_000,
    maxWorkers: 2,
    exclude: ['**/__e2e__/**'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
});
