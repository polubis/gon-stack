---
ticket: VYB-1374
scope: parka
summary: Redate share progress migration to fix the Parka deploy
why: Production db push refused a migration dated before an already applied one, so the Parka deploy of a72af5c5 failed.
date: 2026-12-24
tags: [deploy, database]
---

- `knowledge_share_progress` migration renamed from 20261224090000 to 20261224103000, content unchanged
  - Never applied in production; does not touch any object of 20261224100000; stays before 20261224110000 of PR #393
  - `--include-all` on production rejected: history order would differ from file order
