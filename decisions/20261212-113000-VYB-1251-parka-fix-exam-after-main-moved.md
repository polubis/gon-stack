---
ticket: VYB-1251
scope: parka/knowledge
summary: Fix exam reel block to follow the reel player after main moved
why: PR conflicted twice after main split the reel viewer into a player, added the public lesson preview and the copy button.
supersedes: 20261211-181500-VYB-1251-parka-add-exam-reel-block
date: 2026-12-12
---

- Rebased the exam commit twice on fresh main: reel player split, public lesson preview, layout folds, shared ui, then the reel copy button
- Reel viewer, shared tree and share main of main kept as they are; only the exam wiring is added on top
- Exam host (reel id, share slug, link password) enters the shared `ReelPlayer` through an optional `share` field of the reel source
- Shared page viewer passes the visit slug and password: an anonymous visitor of a link still saves the exam under the device id
- Share unit and e2e tests open the lesson in the player first, then take the exam
- Migration 20261211090000 still sorts after the newest main migration, no renumbering
- Evidence: new video recorded on the rebased code (copy button landed after it, untouched by this change)
