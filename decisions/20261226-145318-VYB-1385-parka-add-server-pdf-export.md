---
ticket: VYB-1385
scope: parka
summary: PDF export is a real PDF generated on the server
why: "The PDF choice saved a .txt placeholder; the owner asked for safe server side generation"
date: 2026-12-26
---

- GET /api/data-export/pdf/?tz= is a private procedure; RLS plus a user_id filter scope the rows
- pdf-lib with @pdf-lib/fontkit, pure JS that runs in workerd; Roboto cut to Latin, Greek, Cyrillic and embedded whole
- Text is normalised, unknown glyphs print as ?, a cell is cut at 300 characters or 8 lines
- At most 5000 expenses per PDF, more is a 400 that points to CSV; rows are paged past the PostgREST cap
- CSV stays in the browser; both formats share shared/expense-export/rows
