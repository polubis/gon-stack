---
ticket: VYB-1237
scope: parka/list-changes
summary: One shared reveal for list changes - scroll, settle, flash and sound
why: Scroll, flash and sound fired at different moments and only in some modules, so edits felt out of sync.
date: 2026-12-10
---

- Flash is now driven by `data-flash`, set by one row `ref` (`revealChange`) after scroll to the row has settled (no movement for 200 ms)
- Sound of create/edit writes is held (`queueEffect`) until a settled row asks for it (`awaitEffect`), so flash and sound start in the same tick
  - No row flashes within 1.5 s: sound plays alone. Row finds no write behind it: flash without sound. Reduced motion: sound plays at once
- Written ids (`data.id` of the response) are remembered 4 s, so a list mounting after the write (edit page, then back) still reveals the row
- Every `changeProps` row got `ref={revealChange(phase)}`; categories page and finance limits now use `useListChanges` too
- Skipped: task comments (temp id swap on optimistic save would reveal twice)
- Rule `ux-change-reveal` added in nitpick config
