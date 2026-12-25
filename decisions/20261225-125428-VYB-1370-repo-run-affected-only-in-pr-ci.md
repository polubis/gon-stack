---
ticket: VYB-1370
scope: repo
summary: Run only affected workspaces in PR CI
why: The owner asked for affected-only PR CI, e2e included; skipping must never hide a change that can break other workspaces.
date: 2026-12-25
tags: [ci]
---

- `scripts/affected.mjs` diffs the PR merge commit against its first parent, so stacked PRs use their real base; dependents come from `turbo ls --filter=...name`
- Everything runs on: a file outside one workspace (lockfile, root `package.json`, `turbo.json`, workflows, pinned images, scripts), shared config packages, unresolved base
- Own selection instead of `turbo --affected`, which selected nothing for a root `package.json` change
- Hidden readers declared in the script: apps folder -> `@repo/ports`, `uih-docs` -> `uih` e2e, `.nitpick/` -> nitpick
- Format check covers changed files; dependency audit stays repo-wide, it is lockfile level and the security rule allows zero vulnerabilities
- Jobs always run and only skip steps, so required checks never go missing; `e2e-parka` starts Supabase only when parka is affected
- No run on `main` covers every workspace any more; `pnpm ci:verify` is the full run
- Accepted: a PR retargeted without a push keeps results computed against the old base
