---
title: GS4 query challenges expire after 30 s and are capped at 1024
kind: exploit
cases:
  - query:challenge-expiry-and-cap
---

# GS4 query challenges expire after 30 s and are capped at 1024

**Vanilla:** In `QueryThreadGs4` (Vanilla 26.4), each `RequestChallenge` records its creation time with `new Date().getTime()` (Unix wall-clock epoch milliseconds), while `pruneChallenges()` compares against `Util.getMillis()` (monotonic uptime milliseconds since process start). Because epoch milliseconds are always vastly greater than uptime milliseconds, `challenge.before(now)` is always `false`, so `validChallenges` never expires old challenges and has no size cap. Unauthenticated UDP handshake packets from spoofed or varied source addresses grow the map without bound for the lifetime of the server.

**Calcite:** `Answers` in `src/server/query.calx` records each challenge's timestamp on the same monotonic clock used for expiry (`CHALLENGE_MS = 30000`, 30 seconds), prunes expired challenges on handshake and stat validation, and caps active challenges at `MAX_CHALLENGES = 1024` (evicting the oldest challenge when a new address arrives at capacity). See D2449 in [`docs/decisions.md`](../../docs/decisions.md), which supersedes the unbounded-challenge part of D1165. [`src/test/rcon.calx`](../../src/test/rcon.calx) covers expiry and eviction.

**Why:** Vanilla intended to prune challenges after 30 seconds (`pruneChallenges`), and only fails to do so because of a clock-source mismatch. Fixing the expiry and bounding the map closes an unauthenticated UDP memory-exhaustion vector while keeping normal GS4 query clients working identically.

No rig probe tests 30-second challenge expiry or 1024-address challenge eviction, so `query:challenge-expiry-and-cap` names the case one would have.
