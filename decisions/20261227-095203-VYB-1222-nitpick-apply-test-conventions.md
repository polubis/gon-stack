---
ticket: VYB-1222
scope: nitpick
summary: Apply testing conventions to the whole nitpick test suite
why: Setup was copied across files, some tests checked internals, both bins were untested and the package coverage gate failed
date: 2026-12-27
tags: [testing, conventions]
---

- Area is packages/nitpick, not aligned by earlier runs and outside apps/parka
- Shared setup lives in `src/__tests__/support.ts`: temp projects with cleanup, git, output capture, rule runner
  - `tsconfig.build.json` excludes the whole `__tests__` folder so support code never reaches `dist`
- Checks of constants, promise identity, include arrays and cache file text became behaviour checks through `run` or `readUsage`
- Duplicated rich-commit cases kept in one file only
- Both bins are now tested in-process by import with stubbed argv, stdin and HOME, so coverage includes them
  - spawning was rejected: it needs a built `dist` or an extra TypeScript loader
- Product code unchanged
