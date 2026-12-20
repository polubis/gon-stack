---
ticket: VYB-1323
scope: repo
summary: Revert privacy policy page that broke polubinski.dev layout padding
why: Owner reported missing padding on polubinski.dev after the privacy policy commit, so the whole commit is reverted.
date: 2026-12-20
---

- Reverted ff895041 in full: policy page, shared layout and cookies changes, e2e, tests, 8 visual baselines
- Policy text stays in git history (ff895041, a382caa5) for a later redo
- Revert chosen over a forward fix on owner request
