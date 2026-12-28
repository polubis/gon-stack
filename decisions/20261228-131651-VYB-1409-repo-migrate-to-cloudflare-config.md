---
ticket: VYB-1409
scope: repo
summary: Astro apps move to cloudflare.config.ts on adapter 15 and cf CLI
why: "@astrojs/cloudflare 15 no longer reads Wrangler config files, so the upgrade needs the new format and CLI"
date: 2026-12-28
tags: [dependencies, cloudflare, deploy]
---

- Six apps swap wrangler.jsonc for cloudflare.config.ts; names, compat, observability and bindings unchanged
- cf 1.4.0 replaces wrangler: deploy is cf deploy --prebuilt, wrangler dependency removed
- Build Output moves to .cloudflare/output/v1, so turbo outputs and ignore files include .cloudflare
- E2E and preview servers run astro preview, wrangler dev cannot read the new config
- SESSION KV stays without id (inherited from the deployed Worker); polubinski.dev keeps its id and domains
- Deploy workflows unchanged: cf reads the same CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID
- Committed worker-configuration.d.ts kept; regenerating parka types clashes with msw request types
