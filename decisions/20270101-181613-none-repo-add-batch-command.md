---
ticket: none
scope: repo
summary: Add /factory-batch command with a prepare hook
why: Orchestration was a hand-pasted prompt and its worker lived apart in an agent with an unused single-task mode
tags: [nitpick, factory]
---

- The `factory` agent is gone, its batch mode is the `Worker` section of the command
  - workers are `general-purpose` subagents which read that section from their worktree
  - single-task mode is dropped, with it the `/loop` worker and the sweep which set merged tasks finished
- Nitpick gets a typed `commands` unit, written to `.claude/commands/<id>.md` and pruned like agents
- A command `hook` script becomes a `UserPromptExpansion` hook, so it runs before the model reads the command
  - hooked commands are marked `disable-model-invocation`: a model call would skip the hook
- `scripts/batch-prepare.mjs` makes the batch branch from fresh main, any failure blocks the command
  - it runs `nitpick --pre-commit`: `nitpick:check` fails a clean tree, the decision entry is missing
