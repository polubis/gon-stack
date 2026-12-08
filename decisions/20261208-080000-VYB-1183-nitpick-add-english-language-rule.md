---
ticket: VYB-1183
scope: nitpick
summary: Add English-only communication line to generated CLAUDE.md
why: Model sometimes used Polish in commits, PRs and task updates; one root line makes English the default unless the user asks otherwise.
date: 2026-12-08
---

- Added one line under the title in the entry doc of `.nitpick/config.ts`
- Regenerated `.claude/` with `pnpm nitpick:sync`; `.claude` is gitignored so only config is committed
- Scope covers commits, PRs, task updates, code and docs
