---
ticket: VYB-1382
scope: parka
summary: Keep parka fake-backend specs away from the real API
why: Unstubbed calls filled the wrangler log with 401 stack traces, and axe scanned whatever state a screen happened to be in.
date: 2026-12-26
tags: [testing, e2e, a11y]
---

- shared e2e fixture answers unstubbed `/api/*` with the server's 401 in the `chromium` project only
- context route, so every page route of a spec still wins and real-backend specs are untouched
- screen a11y checks seed each screen through the finance fake backend and wait for its data before axe runs
- time MSW server answers `/api/settings/`, asked by the view headline; it stays out of recorded calls
- `Broken pipe` lines from static chunks aborted on page close stay: not an API call, not fixed from test code
