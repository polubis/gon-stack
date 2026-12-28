---
ticket: none
scope: repo
summary: All dependencies bumped to latest, four majors held back
why: Stay current with audit at zero; holds are versions that break tests or need a migration
date: 2026-12-27
tags: [dependencies, security, testing]
---

- Held @astrojs/cloudflare 14.4.11: 15 drops wrangler.jsonc, needs cloudflare.config.ts per app
- Held jsdom 29.1.1: 31 breaks 71 parka tests
- Held msw 2.15.0: 3 loses request credentials and jsdom multipart uploads in parka tests
- Held @axe-core/playwright 4.13.0: 4.14 label-in-name rule counts aria-hidden initials and badges
- Supabase CLI 3 targets local by default: deploy runs db push --remote --yes
- jest-dom 8 imported via /vitest, mermaid 13 dropped htmlLabels (labels are always SVG text)
- Overrides left only for css-select, css-what, postcss-selector-parser; picomatch exception removed
- Stale minimumReleaseAgeExclude entries removed
- Visual baselines refreshed for the Playwright 1.66 Chromium, open plan select shot can flake
- Node 24 and pnpm 11 unchanged: toolchain, not project dependencies
- dompurify and mermaid versions live in the catalog with the rest
- Parka e2e proves diagrams draw with labels, fit a 320 px screen and follow the saved theme
