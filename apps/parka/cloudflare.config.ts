import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'parka',
    entrypoint: '@astrojs/cloudflare/entrypoints/server',
    compatibilityDate: '2026-02-24',
    compatibilityFlags: ['nodejs_compat', 'global_fetch_strictly_public'],
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
    },
    observability: { enabled: true },
  },
});
