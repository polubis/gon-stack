---
ticket: VYB-1354
scope: parka
summary: comments newest first and 15 attachments per task
why: owner wants latest notes on top and 5 files per task was too few, in the app and over MCP
date: 2026-12-24
---

- Task comments are listed newest first in the app and in mcp_list_task_comments, ties broken by id descending
  - A new comment is added on top and the editor opens above the list, next to the "add" button
  - Adding no longer unfolds the whole list since the new comment is already in the preview
- Task history was already newest first in both surfaces, so it stays as is and is now locked by a database test
- Attachment limit is 15, enforced by the upload route, the table trigger and both MCP ticket functions
  - MCP tool descriptions read the shared constant, SQL keeps its own number
- Migration 20261224100000 must be applied to the deployed database together with the app deploy
