---
ticket: VYB-1386
scope: parka
summary: Speed up Parka app boot and ask for settings and avatar once
why: Settings boot asked for settings 3 times and the avatar twice, and the session check waited a fixed second
date: 2026-12-26
tags: [performance, boot]
---

- Removed the 1 s minimum of the checking screen
  - Supersedes the VYB-1367 note that kept it as product behaviour; VYB-1386 reports it as slow start
  - The app still renders only after the server says who is signed in and the device is reconciled
- Settings and avatar reads are shared only while in flight, nothing is kept once answered
  - Replaces the first 5 s window, which could show a device added elsewhere up to 5 s late
  - Boot callers always overlap: the router renders nothing until the view chunk has arrived
  - Checked with the settings chunk held back 2 s, still one request for settings and one for avatar
  - Saving settings, avatar or device photo drops the running read, later callers ask again
  - The reads have no abort signal, one caller must not cancel a request others wait for
- Grouped `lucide-react` and `rxjs` into one chunk each
  - Settings boot went from 65 to 44 JS files, finance from 93 to 64
  - Sign-in downloads about 60 kB more uncompressed JS, it gets every icon
  - Grouping own modules too was rejected: it pulled lazy view dependencies into the boot
