---
title: A lone surrogate in JSON text is U+FFFD
kind: platform
cases:
  - text:json-lone-high-surrogate
  - text:json-lone-low-surrogate
---

# A lone surrogate in JSON text is U+FFFD

**Vanilla:** a `\u` escape of half a surrogate pair, with no other half beside it, makes a Java `String` holding that lone surrogate. Gson writes it back as it is, and NBT writes it in Java's modified UTF-8, as the three bytes of that half (`ed a0 bd` for `\uD83D`).

**Calcite:** a `String` is UTF-8, which can't hold half a surrogate pair, so the escape reads as U+FFFD, the replacement character ([`src/json/strict.calx`](../../src/json/strict.calx)). Gson's JSON output and NBT's modified UTF-8 write that instead (`ef bf bd`).

**Why:** Calx's text is UTF-8 by its type, and no constructor makes a `String` of bytes that aren't. A pair, escaped as two halves together or as one code point, is kept whole and matches vanilla.

The `text` probe sees it in a component's `text` field; nothing else in the game reaches a lone surrogate, which no UTF-8 file or packet can carry.
