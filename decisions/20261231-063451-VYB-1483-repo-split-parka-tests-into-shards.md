---
ticket: VYB-1483
scope: repo
summary: Shard parka unit tests and keep the Turbo cache in PR CI
why: One verify job ran every test with nothing kept between runs, taking 280-541s
date: 2026-12-31
tags: [ci, speed]
---

- `verify` became a gate job over `checks` and four `test-parka` shards, so the required check name stays.
- Gate runs with `always()` and accepts only `success`, since a skipped required check counts as passed.
- Turbo cache kept per job with `actions/cache`; the E2E key carries the container image, shared through a YAML anchor.
- PR CI drops `GITHUB_SHA` for Turbo: `build` hashes it, so no build, type check or test could be reused.
- `//#format:check` ignores `.turbo`: a restored cache matched its `json` input glob and forced a miss.
- A PR reuses only its own or the base branch cache; nothing saves on `main` yet.
