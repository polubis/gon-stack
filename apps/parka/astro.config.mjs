// @ts-check
import process from 'node:process';
import { createAstroConfig } from '@repo/astro-config';
import pkg from './package.json' with { type: 'json' };

/** `package.json` version + commit, so every deploy yields a new version. */
const APP_VERSION = `${pkg.version}+${process.env.GITHUB_SHA?.slice(0, 7) ?? 'dev'}`;

const config = createAstroConfig({
  site: 'https://parka.com',
  // Shared links are private: never listed.
  sitemap: { filter: (page) => !new URL(page).pathname.startsWith('/share/') },
});

/**
 * Icons and RxJS operators are used a few at a time by many views, so each got
 * a chunk of its own, and an app page booted with dozens of tiny requests.
 */
const SHARED_LIBS = [
  { name: 'icons', test: /lucide-react/ },
  { name: 'rxjs', test: /rxjs/ },
];

export default {
  ...config,
  vite: {
    ...config.vite,
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: { codeSplitting: { groups: SHARED_LIBS } },
          },
        },
      },
    },
    define: {
      'import.meta.env.PUBLIC_PARKA_APP_VERSION': JSON.stringify(APP_VERSION),
    },
  },
};
