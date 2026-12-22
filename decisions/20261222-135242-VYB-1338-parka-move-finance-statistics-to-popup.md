---
ticket: VYB-1338
scope: parka/finance
summary: Move finance statistics into the popup behind the chart icon
why: The view and its two swipe neighbours drew charts, limits and categories on every period move; statistics are now drawn only when asked for.
date: 2026-12-22
tags: [finance, statistics, performance, modals]
---

- The finance view keeps the period control, the summary card and the expense list; categories, limits and the spending chart live in the statistics popup, mounted only while open
- Shared StatsButton takes an optional dialog; time and knowledge keep the "work in progress" popup
- The popup reuses DetailDialog with a new wide variant and the URL modal stack, so limit, category and bucket popups stack over it and reload restores them
- Filters apply as before (categories and chart); limits still count everything, so the filter note names only what is narrowed
- No period control inside the popup, the period of the view rules it
- "Ustaw limit" on the summary opens the new limit form, the limits card is no longer on the page to scroll to
- A link to the all-categories popup without the statistics is dropped, otherwise it would block popups above it
- At xl the summary and the list sit side by side; category limits are one column from lg up
