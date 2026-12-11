---
ticket: VYB-1251
scope: parka/knowledge
summary: Add exam reel block with limits and saved results
why: Courses need graded tests next to the practice quiz, with limits set in Markdown and results kept per account or device.
date: 2026-12-11
---

- New fenced block `exam`: quiz items plus REQUIRED header `attempts:` (1-10), `duration:` (min), `question-time:` (s, within the duration); pure parser in `shared/knowledge-blocks`, shared by server and UI (quiz parser moved there too)
- Invalid exam = readable error: UI card with tech code, inline error in the reel editor (save disabled), 400 from reel API and MCP create/update tools
- Viewer `exam.tsx`: first touch (click or focus) shows rules notice, then one question at a time, per-question and total timers, unanswered = wrong, retry until attempts are used; swipe is not intercepted
- Table `knowledge_exam_results` (migration 20261211090000): RLS read for the taker and the reel owner, no direct writes; all writes through `knowledge_exam_submit`
- Anonymous visitors of a share link are saved under a random 24-byte hex device id kept in localStorage (no PII); signed-in takers are saved to the account (the id is stored too, so device and account can be linked later)
- Server enforces: reel reachable (own reel or inside the link, password with the shared lock counter, expiry), attempts limit read from the reel body, 30 saves per session per hour, 600 anonymous saves per reel per hour
- Attempt number is counted in the database, never sent; new endpoints `/api/knowledge/exams/attempts/` and `/results/` (public procedures, zod in/out), existing share endpoints untouched
- Share page keeps the link password in memory only to pass it to the exam endpoints
- MCP: authoring guide gets an Exam block section, lesson-from-source guide and skill (`.nitpick`, v2) get the block, reel tool descriptions mention it
- Deferred (not a backlog task): MCP tool to read exam results, results view for the owner, claiming earlier anonymous results after sign-in
- Evidence: video of exam creation with validation, first-touch notice, timed and limited attempts, account and anonymous saves
