---
ticket: VYB-1077
scope: parka/modals
summary: Equal side and vertical padding in scrollable modals
why: Scrollbar gutter reserved on both edges made modal side padding about 33px against 20px vertical
date: 2026-11-30
---

- Cause: scroll-in-radius reserved scrollbar-gutter both-edges, adding 0.75rem per side on top of p-5
- scroll-in-radius now publishes --scroll-gutter and applies gutter and custom scrollbar only for fine pointers
- New utilities modal-px-* and modal-bleed-* subtract the gutter, so sides equal the vertical padding
- Applied via MODAL_PADDING, ModalFooter, cookie banner, finance tour, backlog footer, filter and account drawers
- Touch devices keep overlay scrollbars, no gutter, no change
- Tradeoff: fine-pointer detection assumes classic scrollbars on desktop
