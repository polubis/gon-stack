---
ticket: VYB-1288
scope: repo
summary: Add standalone @repo/ports package, not wired in
why: One static registry of dev, e2e and Supabase ports ends clashes between apps; wiring comes later.
date: 2026-12-19
tags: [ports, tooling]
---

- New packages/ports (@repo/ports) modeled on nitpick: TS, no deps, wildcard exports, no barrel, bin ports
- Registry: append-only app index; dev 4400, e2e 4500, supabase inspector 9300, supabase 20000 + 10*index with fixed offsets
- All ports below 32768 (Linux ephemeral range), none on reserved tool ports
- API: portFor, urlFor, supabasePorts, supabaseUrl, supabaseEnv (PORTS_* names for config.toml env()), ownerOf
- CLI: who, check (unregistered apps, supabase literals, repo port literals), run (injects Supabase env)
- check reports existing literals on purpose: nothing consumes the package yet
- Kept: config.toml env() works for all 8 port keys and fails loud when unset; astro dev needs vite.server.strictPort after shared vite key
- Unit tests: unique ports, range, reserved, apps on disk, env names, disjoint blocks
