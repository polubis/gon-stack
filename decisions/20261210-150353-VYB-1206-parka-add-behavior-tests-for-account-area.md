---
ticket: VYB-1206
scope: parka/testing
summary: Add behavior tests for untested account and category code
why: Coverage showed screens and helpers with no behavior tests in settings, categories, notifications and auth.
date: 2026-12-10
---

- Area chosen from coverage: categories, notifications, settings, shared/auth, shared/sort (no overlap with knowledge or data-export)
- 11 new test files, 56 tests, public behavior only, accessible selectors, msw for HTTP
  - categories: editor form (create, validation, duplicate name, rename, confirmed delete, not-found), shell (error, retry), modal frame
  - notifications: inline diff marks, unread sync on view change
  - settings: load failure with code, way back, retry
  - auth: withAuth guard, minimum check delay, tab channel, logout dialog
  - sort: direction helpers
- Router-bound views rendered via real memory router with trailing slash `always`, matching the app
- Existing tests in the area already followed conventions (no fetch stubs, no e2e selectors), so no rewrites
