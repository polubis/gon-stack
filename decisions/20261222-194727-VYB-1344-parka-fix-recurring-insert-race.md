---
ticket: VYB-1344
scope: parka
summary: insert due charges with a DB function ignoring any conflict
why: parallel reads hit the second unique key of expenses and returned 500; supabase-js upsert names one only
date: 2026-12-22
---

- `insert_recurring_expenses` (security invoker) does `on conflict do nothing` with no target; both unique keys stay
- Retry on 23505 rejected: it hides the race
- Charges are built in SQL from the rule row; products and notifications stay in TS, fed by the returned days
- Time tasks keep their upsert: the task key trigger serializes inserts of one account, so they do not race
- HTTP race is timing dependent, so pgTAP pins the root cause deterministically and the parallel e2e covers behavior
- Deploy order needs nothing manual: the workflow runs `supabase db push` before the Worker
