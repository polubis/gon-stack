// @ts-check
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import { devPort } from '@repo/ports/worktree';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const uihSrc = fileURLToPath(
  new URL('../../packages/uih/src', import.meta.url),
);

// Linked git worktree only; `--port` still wins.
const port = devPort('uih-docs', process.cwd());

// Pure SSG. `@repo/uih` is aliased to its sources (not `dist`), so edits in
// the library hot-reload in `astro dev` without rebuilding the package.
export default defineConfig({
  site: 'http://localhost:4321',
  ...(port && { server: { port } }),
  trailingSlash: 'always',
  output: 'static',
  devToolbar: { enabled: false },
  integrations: [mdx(), react()],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: [
        {
          find: /^@repo\/uih\/button$/,
          replacement: `${uihSrc}/button/index.tsx`,
        },
        {
          find: /^@repo\/uih\/button\/index\.css$/,
          replacement: `${uihSrc}/button/index.css`,
        },
        { find: /^@repo\/uih\/themes\//, replacement: `${uihSrc}/themes/` },
      ],
    },
  },
});
