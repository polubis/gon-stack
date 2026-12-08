---
ticket: VYB-1182
scope: parka/time
summary: Move task row padding from the tile to its content
why: Row flash highlight painted the whole padded tile, so the content touched the highlight edge with no gap.
date: 2026-12-08
---

- `TaskRow` li has no padding now, the flash/shimmer fills the full tile edge to edge
- Padding moved to the stable inner wrappers with the same values: content column and a new wrapper around advance button and menu
  - flat rows keep no side padding, as before
- Flat rows have no radius, so their flash was square; flash phase adds `rounded-2xl` there, highlight matches the rounded tile
- Same component serves recurring and normal tasks, so both are fixed
- Tests: existing time suite green (401), no markup change visible to accessible selectors
- Evidence: video on real Supabase backend, advance step flash with labeled tile
