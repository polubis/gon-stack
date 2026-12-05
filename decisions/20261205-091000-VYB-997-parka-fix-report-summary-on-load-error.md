---
ticket: VYB-997
scope: parka/reports
summary: Hide month summary card when report load fails
why: Failed load left an empty store, so the summary card showed fake 0,00 zl totals next to the error and misled the owner.
date: 2026-12-05
---

- Report view renders summary card only when no load error and month not empty; error state stands alone with retry and back.
- Downloads stay disabled on error, unchanged.
- Test added to reports-flow: failed load shows tech code, no summary card.
- Recorded in Playwright on 320, 480, 640, 768, 1024, 1280, 1440, 1920 px with mocked 500 then retry.
