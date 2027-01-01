---
ticket: none
scope: kdebek
summary: Pin the footer year in the home visual test to the baseline one
why: The static page bakes in the year of its build, so the home baselines failed once the year changed
---

- The visual test rewrites the footer copyright year before the screenshot
  - A fixed browser clock cannot reach the year, the footer is rendered at build time only
- Keeps the linux and win32 baselines as they are, no re-recording
- Masking the line was rejected, it needs new baselines and hides the rest of the text
- The app still shows the current year
