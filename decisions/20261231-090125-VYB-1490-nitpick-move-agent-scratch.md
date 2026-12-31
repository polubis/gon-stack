---
ticket: VYB-1490
scope: nitpick
summary: Factory keeps large scratch data on disk and removes it
why: Scratch clones filled the /tmp tmpfs and an install hit ENOSPC
date: 2026-12-31
---

- Factory agent: new `Scratch data` section for single-task and batch mode
  - Location `~/.cache/factory-scratch/<task-id or branch slug>/`, never `/tmp`
  - Outside the repo, so no workspace or lint globs pick clones up
- Both clean up steps require removing the own scratch directory
