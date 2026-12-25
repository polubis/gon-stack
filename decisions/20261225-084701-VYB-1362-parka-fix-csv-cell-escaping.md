---
ticket: VYB-1362
scope: parka/reports
summary: Escape CSV cells in reports and data export
why: A shop name with a semicolon or newline broke columns, and one starting like a formula ran in spreadsheets.
date: 2026-12-25
tags: [security, csv]
---

- One `toCsv` helper in shared code serves both the report CSV (also embedded in the full report) and the data export
- Cells with semicolon, comma, quote, tab or line break are quoted, quotes doubled
- Cells starting like a formula (= + - @, full-width forms, after spaces too, tab, CR, LF) get a leading apostrophe
  - Trade-off: the apostrophe stays visible to tools that read the CSV as raw data
  - Plain numbers such as -12.50 are left as they are, so amounts stay numeric
- The PDF placeholder text is not CSV and stays unchanged
