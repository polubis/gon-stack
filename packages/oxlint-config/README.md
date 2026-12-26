# @repo/oxlint-config

Shared Oxlint presets. Workspace `oxlint.config.ts` exports one of them.

- `base`: plain TS packages.
- `react`: `base` + React and compiler rules.
- `next`: `react` + Next.js rules.
- `plugins/repo.ts`: own rules, `repo/no-undeclared-env-vars` (env reads must be
  in `turbo.json`) and `repo/no-test-id-locator` (e2e uses typed `getByE2e`).

Every `lint` script runs
`oxlint --type-aware --type-check --deny-warnings`.
