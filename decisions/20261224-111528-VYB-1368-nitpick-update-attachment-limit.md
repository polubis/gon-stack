---
ticket: VYB-1368
scope: nitpick
summary: Factory agent states 15 attachment files
why: "Parka takes 15 files per task (PR #390), factory docs still capped proof at 5"
date: 2026-12-24
---

- `.nitpick/config.ts`: factory evidence step says max 15 files, was 5
- Matches `ATTACHMENT_MAX_COUNT` in `apps/parka/src/shared/attachments/rules.ts`
- `.claude/` is gitignored: run `pnpm nitpick:sync` to refresh the local copy
