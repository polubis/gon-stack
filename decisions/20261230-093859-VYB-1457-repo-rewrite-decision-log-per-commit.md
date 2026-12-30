---
ticket: VYB-1457
scope: repo
summary: Decision log rule now says one entry per commit
why: Owner chose per commit; hook already enforces it, rule text said per session
date: 2026-12-30
---

- Owner decision (VYB-1457): one decision entry per commit, not per session
- `packages/nitpick/src/rules/decision-log.md` and `decision-log-template.md`: "Each session ends with one decision entry" → "Each commit adds exactly one new decision entry"
  - a commit that only moves or edits `decisions/` files needs none (same as hook)
- `.nitpick/config.ts` doctor step 3: "for this session" → "for this commit"
- `.nitpick/skills/mp4-powerpoint/SKILL.md`: "Session end: one decision entry" → "Each commit: one new decision entry"
- root `README.md`: decision table, "How we work" item 4, `decisions/` tree comment, contributing line now say per commit
- No change to `.husky/` or hook logic (`packages/nitpick/src/rules/decision-log.ts` untouched)
