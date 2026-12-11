---
ticket: VYB-1248
scope: parka/knowledge
summary: Move reel copy button into the extracted reel player
why: Main split the reel viewer into a shared ReelPlayer, so the copy button moved there and is fed by an optional notify source.
date: 2026-12-12
supersedes: 20261211-114500-VYB-1248-parka-add-reel-copy-button
---

- rebase onto main (share links, public preview): reel-viewer.tsx conflicted because main moved the player into reel-player.tsx
  - kept main's split, ported the copy button and check-mark state into ReelPlayer
  - `ReelSource.notify` is optional: the app viewer passes it, the read-only public preview shows no copy button
- behavior, tests and `animate-copy-pop` token unchanged
