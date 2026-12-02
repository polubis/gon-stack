---
ticket: VYB-1144
scope: parka/knowledge
summary: add CodeMirror syntax highlight and tighter reel header gap
why: code in reels showed as flat text and reset/close buttons sat too far apart
date: 2026-12-02
---

- `CodeBlock` colors fenced code via `@codemirror/language-data` parsers and `@lezer/highlight`, static spans, no editor instance
- Language from fence tag (aliases too), else guessed: JSON, HTML, CSS, then clean parse as Python or TypeScript; unknown stays plain
- Label above block shows the language, "(wykryty)" when guessed
- Syntax colors are `--syn-*` tokens in `index.css`, light and dark, contrast on the track surface
- Reel viewer header gap reset/close 0.75rem -> 0.25rem
- Security: overrides bump minimatch 11.0.9 and ws 8.23.0 (new advisories blocked pre-commit audit)
- Deps via catalog; override pins `@codemirror/language` 6.13.1 to dedupe with mdxeditor copy
- Risk: PR 246 (VYB-1145) also edits `pnpm-workspace.yaml` and lockfile, rebase may need lock regenerate
