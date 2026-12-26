---
ticket: VYB-906
scope: repo
summary: Red asterisk on every required form label across the apps
why: Login, sign-up, exam and profile forms hid which fields are required, and Parka read the asterisk aloud
date: 2026-12-26
tags: [ux, accessibility, forms]
---

- The UX rule `ux-required-mark` already existed in the nitpick config, so no rule was added
- The asterisk is a pseudo-element on an empty `aria-hidden` span, so label text and accessible name stay as they were
  - Each app keeps its own tiny `RequiredMark` with its own danger colour, no shared package for one span
- A field is required when saving fails without a value or the form already declares it
  - Selects and radios that always hold a default stay unmarked
  - Static Talent Orbit mockups without validation stay unmarked, except dates their copy called required
- The mobile select trigger is a button, where `aria-required` is not allowed, so it describes itself as required
- Share link password is required only after choosing to change it
