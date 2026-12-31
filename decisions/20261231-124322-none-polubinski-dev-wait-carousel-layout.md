---
ticket: none
scope: polubinski-dev
summary: Wait for carousel layout in the reduced motion test
why: Positions were read before the carousel placed its slides, which looked like motion under load
---

- Carousels are created after hydration and place their tracks once, so hydration alone is not a ready signal
- The test now waits until both tracks are placed before it compares slide positions
- No motion happens under reduced motion, so the product is unchanged and the still-slides check is as strict as before
