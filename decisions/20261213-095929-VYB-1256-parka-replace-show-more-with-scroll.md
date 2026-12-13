---
ticket: VYB-1256
scope: parka/shared-ui
summary: Show whole lists in fixed scroll boxes, drop show-more popups
why: Owner wants every card to hold its full list by scrolling, with no button or popup, and no layout jumps.
date: 2026-12-13
---

- One ScrollBox replaces FoldedList, FoldedBox, ShowAllFade and ShowMore
  - fixed height per breakpoint token, focusable only while it scrolls
- Popups removed: finance expenses, upcoming, categories; knowledge topics; stats and dashboard folds
  - week, day and range views no longer open the period popup, month and year still do
- Day view regular and recurring tasks share the taller list height
- Upcoming payments stay a three-row box inside the expenses card, every rule, nearest first
  - not stretched to the expenses list height: it is a preview inside one card, not a tile of its own
- Task comments and attachments use a fixed box too, a new entry scrolls into view
- Left as is: month calendar "+N więcej" opens the day, notifications page loads further pages
- Old links with modal=expenses, upcoming, categories (finance) or topics open nothing
