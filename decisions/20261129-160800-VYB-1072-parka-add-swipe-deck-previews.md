---
ticket: VYB-1072
scope: parka/swipe
summary: Swipe shows neighbour views and commits at a third of the width
why: Empty space beside the dragged view and a fixed 64px commit made swipe feel broken and not cancellable.
date: 2026-11-29
---

- New shared `swipe-deck` (hook + track) replaces `usePeriodSwipe` internals and `useCatalogSwipe`
  - Track follows finger 1:1, rubber band where no step possible
  - Commit at 1/3 of track width, below it glides back
- Neighbours render only while dragging (no duplicate DOM at rest), inert and aria-hidden
  - Finance and time: placeholder skeleton of same shape (other periods are not loaded)
  - Knowledge: real summary and topics of the neighbour catalog (already in store)
- Commit animates out first, then steps, so the new view appears where the preview was
- Tests: swipe distances raised above a third, added cancel and preview cases
