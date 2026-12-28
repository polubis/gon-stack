---
ticket: VYB-1223
scope: repo
summary: Align polubinski-dev tests with conventions and close gaps
why: Home page, navigation, data fetch and consent persistence had no behaviour tests
date: 2026-12-28
---

- cover data fetch with msw, never by replacing fetch
- query by role and name; id lookup only where anchor resolution is the behaviour
- shared jsdom stubs and context render helper in `src/__tests__`
- e2e reuses shared viewports and consent seeds, unused commands dropped
- production code unchanged; found defects reported, not fixed
