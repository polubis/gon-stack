---
ticket: VYB-330
scope: parka/home
summary: Cover home and privacy crash screen with retry and way back
why: Both modules had render tests but the ErrorBoundary fallback (code, retry, back link) was unguarded, unlike ai-info.
date: 2026-12-04
---

- Module picked: home (1 test file) plus privacy, both lacked error path tests
- Added home-error test: crash shows HOME_RENDER, message, back link, retry restores landing
- Added privacy-error test: same for PRIVACY_RENDER, back to settings
- Style copied from ai-info-error test, crash forced via mocked child
- No production code changed
