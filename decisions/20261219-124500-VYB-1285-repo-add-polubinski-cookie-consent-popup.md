---
ticket: VYB-1285
scope: repo
summary: Add kdebek-style cookie consent popup to polubinski-dev
why: Analytics must load only after consent, same behavior as kdebek, themed to polubinski.dev.
date: 2026-12-19
tags: [cookies, consent, csp]
---

- Ported kdebek `shared/cookies` (consent core, storage, Astro dialog, e2e) into polubinski-dev with its own storage key `polubinski-dev:cookie-consent`.
- Styled with polubinski tokens only (dark bg, green `primary-button`, `--card`, `--line`, `--overlay`, `--z-cookies`).
- Dropped policy link and manual mode: polubinski-dev has no privacy policy page.
- Cloudflare beacon token left empty on purpose; loader no-ops until owner pastes it in `cloudflare-web-analytics.ts`.
- Added kdebek-like security headers and a CSP without script-src (Astro inlines scripts) to `public/_headers`.
- Replaced placeholder e2e with vibe-test setup (`__e2e__/test.ts`, selectors); visual baselines are linux only.
