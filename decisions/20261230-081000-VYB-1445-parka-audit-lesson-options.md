---
ticket: VYB-1445
scope: parka/knowledge
summary: Check stored lessons for answer options that depend on order
why: Quiz and exam options are shuffled, so option-position wording breaks
date: 2026-12-30
tags: [knowledge, quiz, shuffle]
---

- read-only audit of all 89 Parka knowledge topics via get_knowledge_topic, no lesson changed
- every quiz and exam block checked, 804 option lines keyword-scanned in 4 persisted topic outputs
- patterns searched: powyzsze/ponizsze, wyzej/nizej, oba/obie/obu, A i B, pierwsza/druga, all/none/both of the above
- result: none. No option refers to another option, a position or a letter
- false positives kept: "oba/obu" and "pierwszy/drugi" refer to items in the question text, not to option positions
- one topic read before a context compaction; its reading is not in the current context, covered by the earlier pass only
- evidence: .evidences/VYB-1445/lessons-check.txt (uploaded to the task)
