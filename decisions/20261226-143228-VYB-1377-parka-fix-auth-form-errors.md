---
ticket: VYB-1377
scope: parka/auth
summary: Polish auth errors, announced required fields, honest retry
why: Sign-in and sign-up hid required state from screen readers, showed English errors and had a silent retry
date: 2026-12-26
tags: [auth, accessibility]
---

- `Field required` sets `aria-required` on its control, not native `required`, so no browser bubbles replace our validation
  - Applies to every required `Field`; hand-made controls inside a `Field` are left to VYB-906
- Auth errors are translated in the client; the API stays English
  - 409 and 429 map by status, 400 and 401 by the server message, anything unknown gets a Polish fallback
  - A test ties the map to `fromSupabaseError`, so a reworded server message fails there
- Retry runs the same validation as submit
- Sign-up that signs straight in announces the auth change like sign-in
