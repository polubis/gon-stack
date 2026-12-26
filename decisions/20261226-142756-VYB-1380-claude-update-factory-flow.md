---
ticket: VYB-1380
scope: claude
summary: Factory closes merged tasks, starts Supabase and waits for CI
why: Merged tasks stayed in review and a commit without Supabase cost about 15 minutes
date: 2026-12-26
---

- Next Factory run sweeps review tasks: merged PR -> finished
  - Not the merger: it never merges, so it runs before the merge happens
  - Not a GitHub Action: it would need a Parka token as a repo secret
- Supabase: Factory starts it when needed and stops only a stack it started
  - No hook check: PR #402 takes e2e out of pre-commit, a check would then block for nothing
- Attachment limits are not written in the Factory text, the server owns them
  - Production (206dea5) has 15; a tool list saying 5 is a stale client copy
- CI wait is a foreground `gh pr checks --watch`, no background monitor
