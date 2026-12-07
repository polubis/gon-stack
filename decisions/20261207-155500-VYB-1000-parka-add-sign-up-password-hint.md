---
ticket: VYB-1000
scope: parka/sign-up
summary: Show password rule up front on sign-up and link hints to fields
why: Min length rule appeared only after a failed submit, and field hints were not announced by screen readers (WCAG 3.3.2, 1.3.1).
date: 2026-12-07
---

- Sign-up password field shows "Min. 6 znaków." hint under input before any submit.
- Shared Field now gives hint an id; Input points aria-describedby at it, so every form hint is announced with its field.
- Test added to sign-up view: password has accessible description with the rule.
- Recorded before/after in Playwright on 320, 480, 640, 768, 1024, 1280, 1440, 1920 px; no overflow, no layout jump.
