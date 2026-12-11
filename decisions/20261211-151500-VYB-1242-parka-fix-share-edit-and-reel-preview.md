---
ticket: VYB-1242
scope: parka/knowledge
summary: Fix share link editing, show the preview in the reel player
why: Task text was ambiguous, read as broken share editing plus a preview that should look and move like the app's reel viewer.
date: 2026-12-11
---

- Reading: "time module" is knowledge, where VYB-1240 added sharing; "edit" is the share form; "like TikTok" is the existing reel viewer. Endpoints, MCP and the static noindex shell stay untouched
- Edit fixes
  - an empty address on edit no longer rotates the public address to a random one: the update procedure keeps the stored slug, the hint says "puste = bez zmiany"
  - the access tree opens on what is shared (partial catalogs, lessons with single reels), so the owner sees current picks at once
- Preview reuses the viewer: `reel-viewer.tsx` split into `reel-player.tsx` (data through a `ReelSource`) and a thin `ReelViewer` feeding it from the store
  - the preview feeds the same player from the shared tree, read only: no progress calls, no reset, no pictures (private bucket)
  - lesson list plus "Zacznij od pierwszej lekcji"; the player sits in the URL stack (Back closes, reload restores); a lesson not in the link opens nothing
- Safe reading of "vertical swipe": the app swipes reels sideways and pulls vertically only into the next lesson; the preview is identical on purpose
  - vertical touch pull is limited by `touch-pan-y` in the app too, left as a backlog task
- Tests: preview component tests, edit tests, procedure test for the kept slug, real-backend e2e for edit and a visitor reading reels with no calls beyond the open
