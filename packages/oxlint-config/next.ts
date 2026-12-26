import { defineConfig } from 'oxlint';
import { react } from './react.ts';

export const next = defineConfig({
  ...react,
  plugins: [...react.plugins, 'nextjs'],
});
