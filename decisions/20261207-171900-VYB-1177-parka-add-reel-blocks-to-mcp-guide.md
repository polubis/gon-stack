---
ticket: VYB-1177
scope: parka/mcp
summary: Document mermaid, slideshow and timeline blocks in MCP guide
why: Agents authoring courses over MCP only knew the quiz block, so they could not use the new reel blocks.
date: 2026-12-07
---

- Guide gets Mermaid, Slideshow and Timeline sections, syntax read from the viewer code (markdown.tsx, media-source.ts, mermaid-block.tsx), not guessed.
- Rules stated: fences ``` or ~~~, slides and stages split by a `---` line, image only as its own `![alt](https://...)` line, http(s) only, strict mermaid (no HTML labels, no click).
- Invalid mermaid falls back to plain code. Mermaid viewer limit 20000 chars is above the 8000 reel limit, so no server validation change needed.
- Tool descriptions of create_knowledge_lesson, create_knowledge_reel, update_knowledge_reel and reel body schemas name the new blocks and point to the guide.
- Tests: guide teaches the blocks, tool descriptions mention them, lesson with all three blocks passes untouched, 8000 char diagram reel accepted.
- Proof: lesson created through real MCP endpoint on local stack, viewer rendered diagram, slides and timeline.
