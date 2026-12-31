---
ticket: VYB-1511
scope: repo
summary: Time agent runs per work category from session logs
why: Reports guessed time per kind of work, while transcripts already hold every timestamp
---

- `pnpm agent:times` reads transcripts; agents record nothing per action, no hook added
- Each gap between messages counts towards the tool call which ends it, so categories add up to the run
- Category comes from tool name and input; a compound command counts once
- Output holds times, categories, tool and model names and tokens; agent descriptions are left out
