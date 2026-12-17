---
ticket: VYB-1210
scope: parka/access-tokens
summary: Align MCP access token tests and cover token procedures
why: Server token procedures had no tests and one 766-line UI test file mixed list, create, manage and extend flows.
date: 2026-12-16
tags: [testing, parka]
---

- area reviewed as a whole: parka MCP access tokens, UI module tests and server procedures
- AREA TAKEN, next duplicate run (VYB-1211) must pick a different area, not talent-orbit, kdebek, knowledge or MCP access tokens
- new server tests: create, list, rename and delete, revoke and resume, rotate, extend
- they run the real procedures over a fake mcp_tokens table in one shared helper, mcp-token-db
- covered: ten token limit, hash only stored, secret only in create and rotate, owner scoping, 404, 409, 400, 401
- UI access-tokens.test.tsx split by behaviour into list, create, extend, manage
- msw backend moved to one shared access-tokens-backend helper
- domain, mapper and format tests extended
- no product code changed
