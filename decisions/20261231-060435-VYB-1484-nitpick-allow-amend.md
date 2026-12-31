---
ticket: VYB-1484
scope: nitpick
summary: Amend keeps the decision entry of the amended commit
why: A fix round amends a commit that already has its entry and was rejected
date: 2026-12-31
---

- Amend: staged files read against `HEAD^`, so the rule sees the whole resulting commit
- Amend detected from the closest `git` ancestor in `/proc`, since git passes hooks no amend signal
  - `prepare-commit-msg` source is `message` for `--amend -m`, author env can match a new commit made in the same second
- No `/proc` or alias hiding `--amend`: checked like a new commit
