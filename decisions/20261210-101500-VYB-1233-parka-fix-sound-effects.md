---
ticket: VYB-1233
scope: parka/sound-effects
summary: Fix sound replay on reopen, soften sounds, add preview buttons
why: Reopening the app replayed assistant sounds and the new sounds were harsh and could stack.
date: 2026-12-10
---

- Cause of replay: reconnect/resume reload of data notified listeners like a live change; `watchDataChanges` now passes origin `notice` or `reload`, only `notice` plays `external`
- Effects also skipped while the tab is hidden
- Sounds: sine/triangle bells, soft attack, low-pass plus compressor on one shared output, lower volume
- Overlap rule: an effect starting within 1 s of another is dropped, never layered
- Settings: speaker button per effect, and on the dictation switch (plays a sample effect), plays a preview regardless of switches; removed the auto-preview on toggle
- Tests: unit for overlap, preview button, origin; e2e `sound-preview.spec.ts`
