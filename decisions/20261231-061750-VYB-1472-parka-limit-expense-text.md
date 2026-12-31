---
ticket: VYB-1472
scope: parka
summary: Server limits expense and recurring text like the forms do
why: The forms limited these fields, direct API calls could still store any length
date: 2026-12-31
tags: [validation]
---

- expense merchant and payment method, recurring name and payment method: 100; product name: 200
- create and update of expenses and recurring rules answer 400 above the limit
- an update accepts an over-long text only when the same row already stores it
  - stored rows are read only when something is over the limit
- checked in the procedures, not in the shared Zod shapes: those also describe responses
- no DB constraint: rows saved before the limits stay valid
