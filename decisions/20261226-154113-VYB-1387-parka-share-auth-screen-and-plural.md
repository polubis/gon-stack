---
ticket: VYB-1387
scope: parka
summary: Share auth screen and Polish plural, fix loading banner text
why: Near-copies drifted and were tested twice; banner CSS leaked into the live region text
date: 2026-12-26
---

- One Polish plural helper in `shared/i18n/plural.ts` (Intl.PluralRules)
  - Replaces copies in time, notifications, data-export and the knowledge exam (a fourth one)
- Sign-in and sign-up render one `shared/auth/presentation/AuthScreen`
  - Each module keeps its own copy, error codes, core and repository
  - Shared form behaviour tested once; module tests keep server flows
- `LoadingBanner` keyframes moved to the `index.css` animation tokens, no `<style>` in the live region
