---
ticket: VYB-1407
scope: parka/finance-tour
summary: Turn the app tour into an animated demo of every feature
why: Six still slides named features without showing them, so users missed much of the app
tags: [tour, walkthrough, animation, a11y]
models: [claude-opus-5-5]
---

- 20 scenes, one per user feature, grouped Start, Finanse, Czas, Wiedza, Konto; each action then result, one Polish caption
- Scenes are fakes from UI parts (Card, Ring, CategoryIcon, tokens) with made-up data, no API calls, aria-hidden
- CSS only, no animation library: new `demo-*` keyframes in index.css, delay via `--at`, play once in under 5 s
  - Elements are styled in their end state; motion-reduce turns beats off, so the still frame is the result
  - `Beat` joins classes without `cn`: tailwind-merge drops `text-caption` next to a text colour
- Shared walkthrough extended, not duplicated: goTo, pause, replay, try; steps get optional `group` and `tryHref`
  - Chapter chips jump to a module, per-group dots jump to a feature, pause/replay hidden when motion is reduced
  - "Spróbuj" ends the tour as completed, then navigates once the tour left the URL (Back is async)
- Demo is `React.lazy` loaded when the tour opens, skeleton meanwhile; app start keeps only the status check
- Saved outcome contract, TOUR_MODAL URL stack and OPEN_TOUR_EVENT reopen unchanged
