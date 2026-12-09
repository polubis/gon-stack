---
ticket: VYB-1201
scope: parka/lists
summary: Unify list rows so change flash spans tile edge to edge
why: Rows had margin and tiny padding, so the update flash looked like a rounded chip inside the tile.
date: 2026-12-09
tags: [ui, lists, animation]
models: [sonnet]
---

- New `shared/ui/list-bleed`: list bleeds out of tile padding (`-mx-4` card, `modal-bleed-5` modal), each row takes it back (`px-4`, `modal-px-5`)
- Applied to expenses (card, modal), knowledge topics (card, modal, backlog, grouped headings), tasks (day, week cards, range, backlog modal)
- `TaskRow` gets `bleed`: square rows divided by lines, no rounded flash or shimmer; `TaskGroups` and `TopicRow` and `ExpenseList` take it as required prop
- Expense card list sits in a clipping wrapper, so the wrapper bleeds and only the modal list bleeds itself
- Left as is: dictionary dialogs, tokens, notifications (flash already fills the whole tile); week hour grid cells
- Proof: slow-mo video on real backend (CSS animation 4x, row timers 4x); row inset equals tile border (1px) for finance, time, knowledge
