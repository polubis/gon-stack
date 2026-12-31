---
ticket: VYB-1516
scope: repo
summary: Remove the boss, worker, doctor and merger agents
why: The owner no longer wants them, factory is the only agent left
---

- Agents removed from `.nitpick/config.ts`, `nitpick --sync` already prunes their generated files
- `witch-doctor` skill is unrelated and stays
- factory sweep now says "bundle PR" instead of naming the merge-queue
