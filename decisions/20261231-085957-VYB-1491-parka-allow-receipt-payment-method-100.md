---
ticket: VYB-1491
scope: parka
summary: Receipt reader accepts payment methods up to 100 characters
why: Forms and server allow 100, the scan cut at 50 and dropped real values
date: 2026-12-31
tags: [validation, receipts]
---

- receipt reader payment method limit: 50 -> 100 (shared SUGGESTION_MAX_LENGTH)
- 100 characters survive a scan; 101 still fails the whole read, as other overlong fields do
- unit test covers the boundary (before the change the 100 case fails)
