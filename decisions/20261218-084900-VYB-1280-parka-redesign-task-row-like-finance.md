---
ticket: VYB-1280
scope: parka/time
summary: Task listing rows match finance and fit every width
why: Task rows had another shape than finance, and breakpoint-only columns left titles one letter wide at in-between widths.
date: 2026-12-18
tags: [ui, parka]
---

- task row starts with the round category avatar, same size as the finance row
- title is semibold, meta line below keeps key, time, category name, step, kind and priority
- row is vertically centered, gap-3 like finance, actions stay on the right
- flat prop removed: category name now shows in grouped lists too
- week cards fill the width with auto-fill columns, a card is never narrower than 20rem
- hour grid of 2xl+ dropped: 7 columns inside max-w-7xl wrapped titles letter by letter
- unused now-line, axis label, grid e2e ids and all-day label removed
- step label stays on one line in the row meta line
- new unit test for the category name in the row
- new e2e spec checks title room and no sideways scroll at 11 in-between widths
- video proof sweeps the viewport 320 to 1920 px and back, week and day views
