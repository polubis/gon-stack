---
ticket: VYB-1373
scope: nitpick
summary: Factory keeps an unmerged PR in review status
why: "Factory runs differed: some marked unmerged work done, one left it for review"
date: 2026-12-25
---

- `.nitpick/config.ts`: factory agent gains a **review** status meaning, PR open and not merged
  - A successful run ends in **review**, `finished` only when the PR state is `MERGED`
  - No review status in Parka: task stays started with a `REVIEW:` comment
- Status names are still not hard-coded, agent reads them from `list_statuses`
- `.claude/` is gitignored: run `pnpm nitpick:sync` to refresh the local copy
