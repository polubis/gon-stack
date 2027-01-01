---
ticket: VYB-1546
scope: repo
summary: Load agent rules by touched file paths
why: Every session paid for all rule files, most of which the task never touches
tags: [nitpick, tokens]
---

- Rule groups and file rules take `paths` globs in `.nitpick/config.ts`, written as Claude Code `paths` frontmatter
- Always loaded: way-of-work, git, decision-log, rich-commit, security
  - security stays unscoped: the personal data stop rule must not depend on which file is open
- `scripts/rules-for.mjs` prints the rules for given paths, factory and way-of-work read only those
  - native loading misses shell edits and sessions editing a sibling worktree, so the script is the fallback
- `claude -p hi` on claude-haiku-5-5, no MCP, 10 runs each: input 30201 -> 26746 tokens (11.4% less)
  - output 28 -> 59 tokens on average, total 30229 -> 26805 (11.3% less)
