---
ticket: VYB-1334
scope: parka/knowledge
summary: Reel read state set by a toggle button, not by viewing
why: Scrolling past a reel marked it done by accident; reader wants explicit control
date: 2026-12-21
---

- Removed auto-mark of the reel on screen from the reel player
- Replaced per-reel reset button with a read toggle (aria-pressed) next to copy
- Lesson reset stays on the end screen, jumps to first reel once confirmed
- Existing progress rows untouched, so reels already done keep their state
- No API, DB or MCP change: set_knowledge_progress already takes done true/false
- E2e step added; reset-lesson e2e needed a marked reel since viewing no longer marks
