---
ticket: VYB-1359
scope: parka/knowledge
summary: Visitors of a shared link can mark reels as finished
why: Shared materials had no way to keep reading progress, unlike exam results
date: 2026-12-24
---

- progress is saved like exam results: account when signed in, else the random device session id
- own table `knowledge_share_progress`, written only through a security definer function with the link access rules
  - owner reading the own link writes `knowledge_reel_progress`, so app and link agree
  - reachability reuses `knowledge_exam_access`: password, lock and expiry honoured, views not counted
- marks are read by a separate call, because the share open request sends no cookies
- reels wait for the marks before the player opens, so a lesson resumes at the first unfinished one
- anonymous marks are not moved to an account after sign in, same as exam results
- no lesson reset and no owner view of reader progress in the public page
