---
ticket: VYB-1274
scope: parka/finance
summary: Revealing a saved row no longer scrolls the capped list box
why: scrollIntoView also scrolled the overflow-hidden box, so the "show all" footer jumped into the middle of the list.
date: 2026-12-14
tags: [ux, lists, bug, a11y]
---

- Fixed in the shared `FoldedList`, so finance, time, knowledge and dashboard boxes are all covered
  - The box uses `overflow: clip`, not a scroll container: no scripted or focus-return scroll can shift it
  - `min-w-0` added because `clip`, unlike `hidden`, keeps the automatic minimum width
- Keyboard focus inside switches the box back to `overflow: hidden`, so a focused row below the fold is still shown
  - Leaving the box returns it to `clip`, which resets the offset
- A saved row wholly below the fold: the page scrolls to the card (rows stay behind "Pokaż wszystkie"), not to empty space under it
  - A partly visible row is scrolled to as before and flashes under the fade
  - Rejected: opening the full list by itself (steals focus), scrolling inside the box (the reported bug)
