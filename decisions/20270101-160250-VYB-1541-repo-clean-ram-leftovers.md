---
ticket: VYB-1541
scope: repo
summary: Make clean:tmp free RAM held by temporary files and dev servers
why: No swap and /tmp in RAM, old session files and orphaned dev servers led to OOM kills
---

- `pnpm clean:tmp` also removes idle session folders in `<tmp>/claude-*/` and `node-compile-cache`, stops orphaned `workerd`
- A session folder is kept while a process uses it, its session runs, or a running transcript names its scratchpad
- A `claude` process without a session registry file keeps all session folders
- Any `node` process outside this run keeps the Node cache, so it stays while MCP node servers run
- `workerd` is stopped only when run from a linked or `.claude/worktrees` worktree, orphaned and older than `--idle-hours`
- `CLEAN_TMP_PROC` swaps the process table for tests; tests set `TMPDIR` and `CLAUDE_CONFIG_DIR` to fake dirs
