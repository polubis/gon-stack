---
ticket: VYB-1433
scope: parka/knowledge
summary: Refuse broken quiz and Mermaid blocks on every reel save
why: A broken quiz or diagram saved without any error and readers saw raw source
date: 2026-12-29
tags: [knowledge, validation, mermaid]
---

- Reel API schema, MCP reel tools and the reels editor treat an invalid `quiz` or `mermaid` block as an error that refuses the save
- Mermaid is checked with the library's own parse pipeline and only its parsers, no renderers
  - `createInstance` from `@mermaid-js/mermaid-base/internal` is not public API, a parity test guards upgrades
  - The 36 `@mermaid-js` packages are direct dependencies and must keep the version of `mermaid`
  - Bundling the whole `mermaid` package was rejected, it takes the Worker to the 3 MB Workers Free limit
- Worker upload grows to 2319 KiB gzip, about 750 KiB under that limit
- Reel contracts are async now, `safeParse` on them throws
- Diagrams and quizzes inside a slideshow or timeline are checked too, ones quoted in a code block are not
- Syntax only is checked, a diagram that parses but fails to draw still saves
- Read paths are not validated, stored invalid reels stay readable
- Moving or editing a stored reel with a broken block is refused until fixed, the UI sends the whole body
