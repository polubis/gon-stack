import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'snowy-silence-df05',
    entrypoint: '@astrojs/cloudflare/entrypoints/server',
    compatibilityDate: '2026-02-24',
    compatibilityFlags: ['nodejs_compat', 'global_fetch_strictly_public'],
    env: {
      ASSETS: bindings.assets(),
    },
    observability: { enabled: true },
  },
});
