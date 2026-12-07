---
ticket: VYB-1164
scope: parka/knowledge
summary: Add slideshow and timeline fenced blocks to reel markdown
why: Reels needed swipeable image/markdown slides and staged timelines, via native code fences, no custom HTML.
date: 2026-12-07
---

- Fences tagged `slideshow` and `timeline` render components; slides and stages split by a `---` line.
- Slideshow: slide is markdown, line `![alt](url)` is image; buttons, arrow keys, swipe, carousel aria.
- Timeline: first line of stage is title, rest is markdown in smaller type; ordered list with aria label.
- Image URLs pass `http(s)` only, no data, javascript or relative; raw HTML stays text.
- Slideshow marked `data-no-swipe` so reel viewer ignores its drag; arrows stop propagation, no reel change.
- Fade-in animation token `timeline-in`, off under `motion-reduce`.
- Branch from main: PR #265 (mermaid) still open, edits kept on separate lines in `markdown.tsx` to avoid conflicts.
