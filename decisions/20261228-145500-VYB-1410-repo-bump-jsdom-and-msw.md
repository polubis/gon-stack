---
ticket: VYB-1410
scope: repo
summary: Upgrade jsdom to 31.3 and msw to 3
why: Both were held back because parka unit tests failed on the new majors
date: 2026-12-28
tags: [dependencies, testing, msw, jsdom]
---

- jsdom 29.1.1 -> 31.3.0, msw 2.15.0 -> 3.0.13 (VYB-1411)
- vitest 5.1.2 patched: cannot read jsdom 31.3 Blob bytes (vitest-dev/vitest#12288), mirrors merged PR 12353
  - remove `patches/` entry at the next vitest release that contains it
- msw 3 renames `onUnhandledRequest` to `onUnhandledFrame` and ignores the old name (would only warn)
  - msw nitpick rule now flags the old name
- jsdom 31 has `matchMedia`: parka setup removes it, app reads a missing one as reduced motion
- jsdom 31 follows browsers on `focus()` inside `focusout`: comment retry test clicks the toast
- msw 3 reads Node fetch off the wire: no `credentials`, no arrival order for parallel requests
  - share test reads `credentials` from the page's `Request`
- jsdom `File` in `FormData` reaches a jsdom-env `Request` empty: upload tests use Node `FormData`
- open: keyboard cannot reach a toast Retry while a modal traps focus
