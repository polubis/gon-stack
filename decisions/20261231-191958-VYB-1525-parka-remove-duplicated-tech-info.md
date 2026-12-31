---
ticket: VYB-1525
scope: parka
summary: Show names once and drop raw technical values from the UI
why: Repeated names, icon ids, hex colours and device UUIDs mean nothing to a user
date: 2026-12-31
---

- category notifications draw icon and colour as an avatar pair; the name stays in the row line
  - a rename drops the row line, the diff already names both
- expense popup and task edit show the device label only, no raw id and no second technical name
  - settings devices card keeps its technical line: that is where devices are managed
- finance list header shows the expense count; a sum appears only when a category chip narrows it below the hero total
