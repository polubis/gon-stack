---
ticket: VYB-1434
scope: parka/knowledge
summary: name Mermaid diagrams from accTitle and accDescr
why: every diagram had the same alt text, so screen reader users could not tell what it showed
date: 2026-12-29
tags: [a11y, mermaid]
---

- alt is `accTitle: accDescr` (either alone works), else `Diagram Mermaid`
  - read from root `<title>` / `<desc>` of the sanitized SVG, no own source parser
  - deeper `<title>`s are node tooltips, ignored
- visible `title` front matter is not used as alt text
- `mindmap`, `sankey` and `block` do not accept these lines; the authoring guide says so
