---
ticket: VYB-1505
scope: repo
summary: Placeholder unit test replaced by a render test of the editor
why: The only unit test asserted nothing, so a broken editor still passed
date: 2026-12-31
---

- `placeholder.test.ts` removed, `editor.test.tsx` added: renders `Main` and expects the demo heading and toolbar
- Selectors are accessible roles and names only, no `data-e2e` in unit tests
- Checked: with editor document emptied the test fails, restored it passes (see evidence)
