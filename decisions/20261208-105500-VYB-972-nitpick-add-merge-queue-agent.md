---
ticket: VYB-972
scope: nitpick
summary: Add merger agent that bundles independent open PRs into one PR
why: Merging many PRs one by one makes one deploy per merge; one bundle PR of independent changes ships them with a single deploy.
date: 2026-12-08
---

- New agent `merger` in `.nitpick/config.ts`; `pnpm nitpick:sync` generates `.claude/agents/merger.md`.
- Reads open PRs: changed files plus decision logs (`ticket`, `scope`, `summary`, bullets).
- Conflict = shared file, shared manifest/lockfile/migration/config, same module or explicit dependency in decision logs, two migrations in one app, or failed dry-run merge.
- Greedy pick oldest first; doubt means skip, a wrong skip costs one deploy, a wrong include breaks main.
- Bundle branch `merge-queue/<datetime>` from fresh main, source heads merged one per commit with `--no-ff`, conflicts never resolved by hand.
- Bundle PR `chore(merge-queue): bundle PR #a #b` lists Included and Skipped tables with reasons, no `Closes` keywords.
- Agent never merges, never force-pushes, never touches source branches.
- Proof: one test bundle PR built by following the agent flow.
- Flow merges picked PRs one per commit with a rich-commit message, hooks reject octopus merges with several decision logs; bundle decision log goes in a final commit.
- Flaky gate failure: retry once, else skip that PR and name the reason in the bundle PR.
