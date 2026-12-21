import { defineConfig } from 'oxlint';
import { react } from './react.ts';

export const next = defineConfig({
  extends: [react],
  plugins: ['eslint', 'typescript', 'react', 'nextjs'],
  ignorePatterns: ['.next/**', 'out/**', 'build/**', 'next-env.d.ts'],
});
