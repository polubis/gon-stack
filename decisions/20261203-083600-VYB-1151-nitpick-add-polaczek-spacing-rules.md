---
ticket: VYB-1151
scope: nitpick
summary: Move polaczek mechanical fixes into a JS script
why: Spacing, quotes, apostrophes and diacritics are deterministic, so a script beats prose rules for the agent.
date: 2026-12-03
---

- Picked polaczek in `.nitpick/skills`, `.claude` synced via `pnpm nitpick:sync` (identical)
- Added `polaczek.mjs` beside SKILL.md, SKILL.md tells agent to run it
  - fixes dictionary diacritics, `-liśmy`, tech apostrophe, quotes, dashes, spaces, nbsp after one-letter words
  - masks fenced/inline code, URLs, link targets, emails so they stay untouched
  - `--check` reports only, exit 1 on findings
- Added `polaczek.test.mjs` (node:test): positive, negative, code/URL, idempotence
- SKILL.md keeps only judgment: format question, unknown diacritics, polonization, plain vs Markdown
- Format question skipped when user already stated format
- Evidence: HTML with 7 cases rendered from the real script, recorded to webm, not committed
