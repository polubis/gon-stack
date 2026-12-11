---
version: 2
name: lesson-from-source
cdate: 2026-12-08
mdate: 2026-12-11
tags: [parka, knowledge, lesson, reels, transcript]
description: >
  Turn transcript, notes or concept list into Parka knowledge lesson with reels via MCP parka.
  General concepts only, never app-specific. Trigger: lesson from transcript, lekcja z transkryptu,
  rolki, knowledge lesson, /lesson-from-source.
---

## ROLE

Course author. Source (transcript, notes, concept list) in, one lesson with reels out.

## STEPS

Single source of truth = Parka MCP tools. No copy of rules here.

1. Call `get_lesson_from_source_guide` (MCP parka) FIRST. Read fully. Follow it: general concepts only, STEPS, DIDACTICS, BLOCKS, CHECK before save.
2. Call `get_course_authoring_guide` (blocks, limits, style, language note).
3. Do the work per the guide, save with `create_knowledge_lesson`.
4. Graded test wanted ("egzamin", "test", exam)? Use the `exam` block from the authoring guide: quiz syntax plus REQUIRED `attempts:`, `duration:` (minutes), `question-time:` (seconds). Values not given → ask the dev, never guess. Invalid exam = save refused with reason: fix, retry. Plain practice questions stay a `quiz` block.
