---
ticket: VYB-1442
scope: parka/a11y
summary: Name share lesson and month day buttons with their visible text
why: WCAG 2.5.3, voice control users activate a control by the text they see and both buttons hid it behind aria-label.
date: 2026-12-30
tags: [parka, accessibility]
---

- Both buttons drop `aria-label` and are named by their content, with a `sr-only` action prefix as in VYB-1416
- `LessonRow` takes `openPrefix` so the shared link says "Otwórz lekcję:" while the app rows stay unchanged
- Month day titles and `+N` overflow are no longer `aria-hidden`, only the colour dots are
  - CSS `display:none` keeps the name to what the current width shows
- The lesson number badge stays in the description, not the name, until the owner decides
