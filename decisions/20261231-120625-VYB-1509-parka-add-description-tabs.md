---
ticket: VYB-1509
scope: parka/time
summary: Task details switch the description between preview and Markdown
why: Task notes are written in Markdown and showed only as raw text
date: 2026-12-31
tags: [tasks, markdown]
---

- Details open on the rendered preview, the second tab shows the text as written
  - choice is not remembered between openings
- Reuses the knowledge `Markdown` renderer, which never injects HTML, imported across modules
- `Segmented` got a compact size for the switcher, `Markdown` a class override
