import { defineConfig } from 'oxlint';
import { react } from '@repo/oxlint-config/react';

export default defineConfig({
  extends: [react],
  ignorePatterns: ['.astro/**', 'dist/**'],
});
