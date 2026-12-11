---
ticket: VYB-1246
scope: parka/shared
summary: Add a calculator popup to every number field
why: Amounts often come from sums or products; a calculator button inside the shared number field lets users compute and insert the result without leaving the form.
date: 2026-12-11
---

- shared: `NumberInput` shows a calculator icon (right side, like the mic) on editable fields, so every number field (finance, product, limits, recurring, share dialog) gets it from one place
- `shared/calculator/`: `CalculatorButton` + `CalculatorOverlay` open a URL modal `calculator:<label>`, same mechanism as dictation (Back closes only it)
  - expression is editable by keyboard or keypad, live result, Enter computes then inserts, Esc cancels
  - `evaluate.ts` is a hand-written parser (`+ - × ÷ ( )`, `,` or `.`), never `eval`
  - inserts through `setNativeValue`, so the field's normal change flow runs; negative or incomplete results cannot be inserted, integer fields round
- Extracted `ui/overlay-dialog.tsx` (`OverlayDialog`, `useOverlayModal`) from the dictation button and overlay, now shared by both: no duplicated popup shell or modal lifecycle
- Tests: evaluator unit tests, field integration tests, finance e2e (video evidence)
