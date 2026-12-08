---
ticket: VYB-1180
scope: parka/knowledge
summary: Make saving reels in the knowledge editor optimistic
why: Reels editor blocked its Save button with a spinner until every write ended; other modules close the form at once and sync behind.
date: 2026-12-08
---

- Store handlers were already optimistic (create, update, rollback, retry toast); the gap was the reels dialog UI.
- Save now closes the dialog at once, like topic and other module forms; result shows from the store, success or error toast follows the server.
- Removed global pending flag (`saving`, `usePending`) from knowledge context and facade: spinner and disabled button gone.
- Media upload keeps local preview with a busy overlay, unchanged.
- Tests: unit test that dialog closes before a 400 ms server answer; e2e real-backend steps reopen the editor after save.
