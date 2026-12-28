import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'polubinski-dev',
    entrypoint: '@astrojs/cloudflare/entrypoints/server',
    compatibilityDate: '2026-02-24',
    compatibilityFlags: ['nodejs_compat', 'global_fetch_strictly_public'],
    domains: ['polubinski.dev', 'www.polubinski.dev'],
    env: {
      ASSETS: bindings.assets(),
      SESSION: bindings.kv({ id: '2ff6952e458946169cd63de99e37865e' }),
    },
    observability: { enabled: true },
  },
});
