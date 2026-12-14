---
ticket: VYB-1270
scope: parka/time
summary: Day view shows regular and recurring tasks in one card
why: Two separate cards split one day in half, and the view should not jump while moving between days.
date: 2026-12-14
supersedes: 20261213-170535-VYB-1259-parka-unify-day-tiles
tags: [ux, layout, skeleton, modals]
---

- one card with one list per category, time order mixes both kinds
- every row names its kind, "Cykliczne" or "Zwykłe", in the card and in the period list
- other views keep the bare recurring icon, their cards are too narrow for two labels
- the task box is the list height plus 4rem, kept for a short or empty day and in the skeleton
- an empty day shows the empty state inside the card instead of the page one
- show all opens the whole day, the tile suffix of the period modal id is gone and old links show every task
- the fold is remounted per day, else its measured fade stays; the shared component is left alone (VYB-1272)
