---
ticket: VYB-1408
scope: repo
summary: TypeScript 7.1.2 with type-aware lint and type check
why: Lint had no type information, so type-level bugs slipped through; TS 6.0.3 was behind
date: 2026-12-27
tags: [typescript, oxlint, astro]
---

- Every workspace on TypeScript 7.1.2, no TS 6 pin; next build works and check-types still runs tsc
- Oxlint options typeAware + typeCheck in the base preset, oxlint-tsgolint at the root
- Astro: @astrojs/check dropped (TS 5/6 only), tsc + @astrojs/ts-content-mapper 0.2.1 (experimental)
- tsc --runExternalCode runs code from node_modules during the type check
- contentMappers live in tsconfig.astro.json: tsgolint rejects them in tsconfig.json
- Astro apps now check in strict mode (TS 7 default), skipLibCheck on like the shared preset
- @emnapi/runtime override narrowed to <2: the forced 1.x broke the mapper (convertToTsx missing)
- tsconfck (via vite-tsconfig-paths) declares peer typescript ^5: warning only, it uses no TS API
- Turbo sync task (astro sync, next typegen) runs before lint and check-types, lint needs ^build
- Rules off with reason: unbound-method and no-misused-spread in tests, redundant types in db-schema
- Not checked anymore: astro check hints; type-aware lint skips .astro files
- eda-store public events typed as async, matching what they always returned
