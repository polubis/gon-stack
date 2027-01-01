---
ticket: VYB-1540
scope: parka/e2e
summary: Split the real-backend e2e into focused tests and enable it
why: The single long flow was skipped, so finance had no real-backend UI coverage in PR CI
date: 2027-01-01
---

- `backend.spec.ts` holds 10 tests, one feature each, each registering its own account; no `test.skip`.
- Emails use `crypto.randomUUID()`: a repeated test in one worker would reuse a module-level address.
- Data a test does not exercise is seeded through the API with the browser session.
- UI writes await their response, and modals kept in the URL are waited closed, before a reload.
- Fixed sleeps and `networkidle` waits are replaced by waits on visible state.
- The old flow was also stale:
  - the tour's pause button is not rendered under reduced motion
  - the category form moved behind "Dodaj", a product closes with "Gotowe", sign out asks to confirm
- Cause of the missing "Kultura" category, reproduced with a held response, not fixed here:
  - a category saved while the first list read is in flight is stored but hidden by that older read
  - the test saves only after the list shows as loaded
- The 30 s timeouts came from one test doing every step; each test now takes a few seconds.
