---
ticket: VYB-1254
scope: parka/shared-ui
summary: Round bleeding fold-list fade so it stays inside card corners
why: The Pokaż wszystkie fade of bleeding lists poked out of the rounded card corners at the bottom.
date: 2026-12-12
---

- FoldedList with bleed gets rounded-b of card radius minus border minus padding
  - tangent to the card frame, clipped by existing overflow-hidden
- One shared fix covers day, range, week, topic lists and stats boxes
- Unit test covers bleed vs non-bleed corners
- Evidence is a static before/after demo, full app needs Supabase
