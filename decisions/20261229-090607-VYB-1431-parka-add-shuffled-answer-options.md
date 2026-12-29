---
ticket: VYB-1431
scope: parka/knowledge
summary: Shuffle quiz and exam answer options
why: Correct option was often written first, so readers passed without knowing the material
date: 2026-12-29
tags: [knowledge, quiz, exam]
---

- Single and multiple choice options are drawn in random order in the shared answer fields, so quiz, exam and share links all get it
- Only the display order changes, picked values stay source indexes, grading and the saved score are unchanged
- One order per mounted question: stable while answering, new on remount and on exam retry
  - Editing the option texts draws a new order
- Radios and checkboxes follow the screen order, native keyboard behaviour is unchanged
- Order-dependent options ("all of the above", "A and B") are not detected or pinned
  - Text matching in several languages is fragile, authoring guides forbid such options instead
