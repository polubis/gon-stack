---
ticket: VYB-1258
scope: parka/shared-ui
summary: Round expenses and topics card footers like the tasks tiles
why: "The show all footer of the finance expenses and knowledge topics cards poked out of the rounded card corners."
date: 2026-12-13
---

- Export CARD_BOTTOM_CORNER from show-all-fade, the class tasks tiles already use
- Finance expenses box and knowledge topics box add it
  - both bleed out of the card padding with their own wrapper, VYB-1254 only rounded FoldedList bleed
- No switch to FoldedList bleed: it would double the row padding and change overflow measuring
- E2E hit tests the footer corners instead of asserting class names
