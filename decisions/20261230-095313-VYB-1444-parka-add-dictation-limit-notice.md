---
ticket: VYB-1444
scope: parka/a11y
summary: Dictation announces text left out at the field limit
why: Insert cut text at maxLength silently, so dictated words vanished unnoticed
date: 2026-12-30
---

- Reported overflow disproved: insert already stopped at `maxLength`; the real gap was a silent cut
- Cut now raises an error toast (`DICTATION_LIMIT_EXCEEDED`) with the limit and the number of characters left out
- Insert never shortens text already in the field, even past its limit
- Insert does not split a surrogate pair at the limit
- Fields without `maxLength` stay unlimited, adding limits to them is out of scope
