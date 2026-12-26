---
ticket: VYB-1388
scope: parka/knowledge
summary: Mark a whole lesson read and redesign the lesson end screen
why: Reels could only be marked one by one and the end screen buttons were long and gave no view of what comes next
---

- Whole lesson can be marked read from the topic menu, the last reel and the end screen
  - PUT on the topic progress route upserts every reel of an own topic, no migration
  - A shared link reuses its per reel save, so no new public endpoint or database function
- End screen has short previous and next titles side by side with horizontal motion
- It lists the catalog of the lesson and of a neighbour lesson, not the whole library, to stay short
