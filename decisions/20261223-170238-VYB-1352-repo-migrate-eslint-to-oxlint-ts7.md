---
ticket: VYB-1352
scope: repo
summary: Replace ESLint with type-aware Oxlint and move to TypeScript 7
why: Task asked for Oxlint with type checks and the newest TypeScript, with timings before and after
date: 2026-12-23
tags: [lint, typescript, tooling]
---

- Oxlint `correctness` plus former ESLint rules from outside that category; presets in `@repo/oxlint-config`
- Own rules replace `eslint-plugin-turbo` and `no-restricted-syntax`, so no `eslint` package is left
- TypeScript 7.1.2 everywhere; Astro apps keep 6.0.3 (catalog `astro`) since `astro check` needs the JS compiler API
- Every `lint` runs `--type-aware --type-check --deny-warnings` and now depends on `^build`
  - `.astro` imports resolve to an ambient type for lint only; `astro check` stays the check for `.astro`
- Off because a fix means a rewrite or the code is deliberate
  - `typescript/unbound-method`, `unicorn/no-useless-spread`
  - Tests: `await-thenable`, `no-misused-spread`, `no-meaningless-void-operator`, `no-thenable`
  - `.astro`: `no-empty`, `no-var`; generated `db-schema.ts`: `no-redundant-type-constituents`
- Not ported: `react/prop-types`, `react/no-deprecated`, `react/jsx-uses-*`, `react-hooks/config`, `react-hooks/gating`, `no-octal`
  - TypeScript or the parser covers them, or they only check compiler setup
- Rebased on main at `38a56150` (auth tests, CSV, reports, data export, share progress and rating): the new code passes lint and check-types unchanged
