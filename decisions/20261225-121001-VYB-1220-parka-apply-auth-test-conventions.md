---
ticket: VYB-1220
scope: parka/auth
summary: Align sign-in, sign-up and account tests with conventions
why: Auth tests checked internal selectors, mappers and stores, captured request bodies, leaked stubs and skipped failure paths.
date: 2026-12-25
tags: [testing, conventions, msw]
---

- Area is parka authentication (sign-in, sign-up, shared/auth); with-auth and use-min-delay tests left to the open lint PR
- Stateful msw session backends prove switching and sign out by outcome instead of captured request bodies
- Mapper, selector, device cleanup, summary and logout dialog tests removed, their behaviour is asserted through the screens
- Redirects observed through the registered navigator instead of mocking the navigation module
- New behaviours: crash screens, keyboard paths, account limit, load retry, expired switch, sign out retry, cross tab refresh
- First stubbed e2e journeys for sign-in and sign-up
- Product code unchanged; missing required semantics on inputs and silent sign-up tab sync reported, not fixed
