---
ticket: VYB-1219
scope: parka/reports
summary: Align report and data export tests with conventions
why: Both areas export user data; their tests patched globals without restoring, read DOM structure and skipped crash and refresh paths.
date: 2026-12-24
tags: [testing, conventions]
---

- Unit, integration and e2e tests of reports and data export reviewed and rewritten as one area
- Object URL and download faking moved to one restorable helper that keeps the real URL constructor
- Per-module msw backends replace repeated fixtures; dates are pinned so file names and totals are exact
- Removed parentElement and last-status-node lookups; files and visible text are asserted instead
- New behaviours: crash screens, quiet refresh after outside changes, retry loading, toast dismiss, full report text
- Reports got their first e2e; data export e2e now saves a real file
- Product code unchanged; false empty state during retry and unescaped CSV cells reported, not fixed
