---
ticket: VYB-1209
scope: repo
summary: Align talent-orbit tests with conventions and cover behaviour
why: Auth endpoints, server adapters, cookie consent, sign-up and home had no unit tests, and e2e checks stopped at WCAG 2.1.
date: 2026-12-13
tags: [testing]
---

- area reviewed as a whole: apps/talent-orbit unit, integration and e2e tests
- auth tested through the API route handlers with msw as Supabase, not by mocking the client
- form tests assert what the browser would send instead of action attributes and closest form
- e2e axe check moved to one helper that includes WCAG 2.2
- target-size on exams-join is excluded for that page only, fix tracked in VYB-1265
- selectors typed per module for home, sign-in, sign-up and cookies, other modules tracked in VYB-1268
- no product behaviour changed, only test code and selector types
- middleware left untested, astro:middleware does not resolve in the current vitest config
