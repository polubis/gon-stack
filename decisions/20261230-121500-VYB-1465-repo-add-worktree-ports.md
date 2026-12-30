---
ticket: VYB-1465
scope: repo
summary: A linked git worktree gets its own dev and e2e ports
why: Parallel agents queued on fixed ports and Playwright could reuse another worktree's server, testing the wrong build
date: 2026-12-30
tags: [e2e, ports, tooling]
---

- `@repo/ports/worktree`: linked worktree = `.git` file pointing into `worktrees/`; slot = hash of its path, 500 slots of 20 ports in 10000-19999
- Main checkout, submodules and CI keep 4321-4327 and Astro's default dev port
- Wired in `vibe-test` (e2e) and `astro-config` plus `uih-docs` (dev); the classic ports stay in each playwright config, registry bands of `@repo/ports` stay unused
- A worktree never reuses a running e2e server: a slot collision fails loud
- `webServerCommand` is now `(port) => string`, so custom commands get the resolved port
- Rejected a port from env or a lock file: something would have to assign it, a path hash needs no state
- Local Supabase stays shared; GoTrue allows any port on the `site_url` host, so `config.toml` is unchanged
