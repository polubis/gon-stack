---
ticket: VYB-1149
scope: parka
summary: Cookie banner is sticky in page flow, never traps the form
why: A fixed banner covered sign-in controls at 320-480 px and had no close button there
date: 2026-12-31
---

- Banner is `sticky` at the end of the document, so it takes its own room and content scrolls clear of it
  - No height measuring in JS
- `scroll-padding-bottom` on the root while the banner shows keeps focused fields visible
- Dismiss button shown on every width
