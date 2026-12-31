---
ticket: VYB-1508
scope: repo
summary: polubinski-dev serves testimonial avatars as its own static files
why: The CSP blocks remote images and visitors must not connect to 4markdown storage
date: 2026-12-31
---

- Build downloads each avatar, resizes it to 96x96 webp with sharp and prerenders it under /avatars/, CSP stays as is
  - Own endpoint instead of astro:assets remote images, where one failed download would fail the build
  - Page and files share one memoized load, so the page never points at a file that was not written
  - File names hash the content, a changed photo gets a new URL
- A failed download drops the avatar, a failed load in the browser swaps to the same initials
- E2E fixtures carry inline avatars through the real pipeline and watch for img-src violations under the preview CSP
