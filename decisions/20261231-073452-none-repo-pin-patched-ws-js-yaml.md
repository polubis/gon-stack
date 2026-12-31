---
ticket: none
scope: repo
summary: Override ws and js-yaml to patched versions
why: audit:check fails on high advisories and every parent pins the vulnerable version
date: 2026-12-31
---

- pnpm overrides in pnpm-workspace.yaml: ws 8.23.4, js-yaml 4.3.3
- Version up not possible: latest miniflare, @cloudflare/vite-plugin and @mdxeditor/editor still pin vulnerable versions
- Selectors bounded to the vulnerable range of the current major, so later releases are not forced down
- Drop the overrides once the parents pin patched versions
