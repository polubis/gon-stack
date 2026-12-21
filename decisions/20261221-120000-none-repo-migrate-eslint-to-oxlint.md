---
ticket: none
scope: repo
summary: Replace ESLint with Oxlint, type-aware
why: Faster lint, one tool; tsgolint adds type-aware rules and TS diagnostics
date: 2026-12-21
---

- Rename `@repo/eslint-config` to `@repo/oxlint-config` (`base`, `react`, `next` TS presets)
- Keep `eslint-plugin-turbo` and `eslint-plugin-react-hooks` as Oxlint JS plugins (`react-hooks-js` alias)
- Port parka `no-restricted-syntax` e2e selector ban to local JS plugin `repo/no-get-by-test-id`
- Configs are `oxlint.config.ts` via `defineConfig`, no JSON
- Lint scripts run `oxlint --type-aware --type-check --deny-warnings`
- Drop `baseUrl` from app tsconfigs, removed in TypeScript 7 (tsgolint)
- Remove `eslint` and its plugins from catalog and every workspace
