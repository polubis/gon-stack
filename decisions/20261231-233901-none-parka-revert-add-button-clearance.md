---
ticket: none
scope: parka/layout
summary: Let the add button float over page content again
why: The area kept free for the button showed as an empty band and left less room for content
---

- Revert the VYB-1523 layout change on finance, tasks and knowledge
  - The mobile scroll area reaches the bottom nav again
  - Pages keep their large bottom padding, so the end scrolls clear of the button
- Trade-off is that the button covers some content while scrolling
- Replace the clearance e2e test with one for the floating button
