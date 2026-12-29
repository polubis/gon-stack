---
ticket: VYB-1441
scope: parka/ui
summary: Give disabled Button variants a visible inactive look
why: Disabled primary Zapisz in reels editor looked enabled, the cta fill ignored disabled state
date: 2026-12-29
tags: [ui, button, a11y]
---

- root cause: `cta` utility sets fill, sheen and text color, no disabled override; only opacity-less `pressable` hover was excluded
- primary disabled: track fill, no sheen, secondary text color, no shadow, no hover fill
- ghost and danger disabled: muted text and border, opacity 60%
- hover fills now `enabled:hover:` so disabled never reacts to hover
- all colors via design tokens, light and dark checked by evidence
- other `bg-brand` buttons (quiz, period range) already dim by opacity, left unchanged
