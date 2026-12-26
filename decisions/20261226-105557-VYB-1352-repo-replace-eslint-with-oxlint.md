---
ticket: VYB-1352
scope: repo
summary: Replace ESLint with Oxlint, TypeScript version unchanged
why: Smaller variant of the Oxlint plus TypeScript 7 PR, limited to the linter migration
date: 2026-12-26
tags: [lint, tooling]
---

- Oxlint only; TypeScript stays on 6.0.3 and no type-aware lint, ESLint was not type-aware either
- Presets and configs are TypeScript (`oxlint.config.ts`, `@repo/oxlint-config`)
  - The preset package lints itself with `base`
  - Next apps allow `.ts` import extensions so `tsc` can follow the preset imports
- Own rules replace `eslint-plugin-turbo` and `no-restricted-syntax`, so no `eslint` package is left
- Rule findings with a simple fix were fixed in code
- `unicorn/no-thenable` is off in tests only, hand-written Supabase doubles are thenables on purpose
