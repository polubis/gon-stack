---
ticket: VYB-1494
scope: repo
summary: polubinski-dev animates nothing under reduced motion
why: Only a few components honored the preference; the rest kept moving and could make visual tests flaky
date: 2026-12-31
---

- One global reduced-motion rule in the base layer instead of per-component variants, so new components are covered
  - Animations run 0.01ms once, keeping forwards end states and animationend; transitions, color ones too, are off
- Carousels are JS driven: auto scroll plugin inactive and embla duration 0 through media breakpoints
- Vertical gauge moved from SMIL to a CSS scaleY animation, because no stylesheet can stop SMIL
  - Its rounded corners are squashed during the 2s rise for visitors who allow motion
- E2E scans both pages for anything able to move and watches slide positions
- Meeting testimonial still swaps every 5s: content rotation without motion, pausing it is left to a separate decision
