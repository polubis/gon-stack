---
ticket: VYB-1433
scope: parka/knowledge
summary: Refuse broken quiz blocks on save and warn about broken Mermaid
why: A broken quiz or diagram saved without any error and readers saw raw source
date: 2026-12-29
tags: [knowledge, validation, mermaid]
---

- Reel body schema (API) and MCP reel tools refuse an invalid `quiz` block with block number, question and reason, like `exam`
- Fence scan shared by quiz, exam and Mermaid checks, a block quoted inside another fence is ignored
- Read paths are not validated, stored invalid reels stay readable
- Moving or editing a stored reel with a broken quiz in the app is refused until fixed, the UI sends the whole body
- Mermaid is not checked server side
  - `mermaid.parse` works in workerd, but the Worker grows from about 1.38 MB to 3.15 MB gzip
  - That is at or over the 3 MB Workers Free limit, `mermaid/slim` ships no diagrams without new dependencies
- The app editor warns about a broken diagram and does not block saving, MCP writes accept it
