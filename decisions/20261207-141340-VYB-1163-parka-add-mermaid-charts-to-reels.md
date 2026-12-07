---
ticket: VYB-1163
scope: parka/knowledge
summary: Add Mermaid chart support to knowledge reels
why: Lessons needed diagrams next to quizzes, markdown and snippets; charts must render safely from GitHub style mermaid fences.
date: 2026-12-07
---

- fenced block with info string mermaid (``` or ~~~, any length, case-insensitive) renders a diagram; GitHub fence rules now used for all code blocks
- mermaid loaded by dynamic import on first diagram, so it stays out of the main bundle
- mermaid initialised with securityLevel strict, htmlLabels off, text size cap
- output SVG sanitized by DOMPurify (no script, foreignObject, handlers), then shown via img data URL so nothing can run or load resources
- invalid diagram falls back to the source as plain code block
- deps added: mermaid 12.4.1, dompurify 3.5.1; pnpm audit:check 0 vulnerabilities
- tests: unit with mocked mermaid (render, fences, strict config, sanitizing, fallback), real-backend e2e step draws chart in viewer
- scope read: "full GFM syntax" taken as GitHub mermaid fence syntax, not a full GFM parser rewrite
- CI fix: multi-fence unit test waited for first diagram only, now waits for both (race under load)
