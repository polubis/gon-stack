---
ticket: VYB-1422
scope: repo
summary: make cf-typegen output pass parka check-types
why: regenerated Workers runtime types clashed with DOM and msw types in parka tests
date: 2026-12-29
---

- parka alone failed: msw `StrictRequest` vs Workers `Request`, HTMLRewriter `Element.append` hiding DOM one
- test backends annotate msw `StrictRequest`; `env.d.ts` restores DOM `Element.append` overload
- no `skipLibCheck` change, no casts
- regenerated `worker-configuration.d.ts` committed in all six apps: parka check-types in CI now covers it
  - old files were placeholders or stale wrangler output
- `cf-typegen` runs prettier on output, so regeneration keeps `format:check` green
