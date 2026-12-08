---
ticket: VYB-1188
scope: nitpick
summary: Add lesson-from-source skill and guide MCP tool for lessons
why: Turning transcripts into Parka knowledge lessons was manual; a skill fixes the workflow, and the guide lives in one MCP tool as single source of truth.
date: 2026-12-08
---

- New skill `lesson-from-source` in `.nitpick/skills`, registered in `.nitpick/config.ts`, synced via `pnpm nitpick:sync`
- Flow starts with authoring guide and catalog/category/tag listing, ends with one atomic `create_knowledge_lesson`
- General-concepts rule plus pre-save checklist; app, company and ticket names only as illustration
- Long sources go to a scratch outline file first, then reels
- Modeled on lesson VYB-1187 (LLM basics, 27 reels)
- New read-only MCP tool `get_lesson_from_source_guide` (strict empty input, `{ markdown }` output) next to `get_course_authoring_guide`
- Guide text in `lesson-from-source-guide.md`, loaded via `?raw`; server instructions mention the tool
- Skill shrunk to pointer: call the tool first, then course guide, then create lesson
- Tests: tool listed, returns guide without data calls, rejects unknown args; e2e tool list now forty-five
