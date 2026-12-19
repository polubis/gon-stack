---
ticket: VYB-1286
scope: parka/finance
summary: Replace "Nadchodzący" label with two recurring marker icons
why: Label cluttered rows; the avatar-corner marker can carry the state alone.
date: 2026-12-19
tags: [ui, parka, finance]
---

- RecurringMark (avatar corner) takes `upcoming`: CalendarClock = recurring, upcoming (not charged, outside sums); Repeat = recurring, charged
- Row label UpcomingBadge removed from the list; row wrap tweak for the badge dropped
- Single row component serves the card and the full-list dialog, so all finance listings follow
- Kept UpcomingBadge in the upcoming payment popup (not a listing)
- Task wording was ambiguous (both icons "recurring + upcoming/not charged"); mapped to upcoming vs charged
- sr-only names: "Cykliczny, nadchodzący" / "Cykliczny, naliczony"; e2e ids finance:recurring-mark(-upcoming)
- unit + e2e updated; vitest finance 246 passed, e2e finance specs passed
