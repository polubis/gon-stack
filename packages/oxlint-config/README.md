# `@repo/oxlint-config`

Shared [Oxlint](https://oxc.rs/docs/guide/usage/linter) configs, extended from each workspace `oxlint.config.ts`.

- `base.ts` — TypeScript + turbo env rule
- `react.ts` — base + React, hooks, a11y-safe globals
- `next.ts` — react + Next.js
- `plugins/repo.ts` — local JS plugin with repo-specific rules (`repo/no-get-by-test-id`)
