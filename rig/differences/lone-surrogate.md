---
title: Half a surrogate pair in lenient JSON text is U+FFFD
kind: platform
cases:
  - text:json-lone-high-surrogate
  - text:json-lone-low-surrogate
---

# Half a surrogate pair in lenient JSON text is U+FFFD

**Vanilla:** in lenient JSON, as Gson's `JsonParser` and vanilla's `LenientJsonParser` read it, a `\u` escape of half a surrogate pair, with no other half beside it, makes a Java `String` holding that lone surrogate. Gson writes it back as it is, and NBT writes it in Java's modified UTF-8, as the three bytes of that half (`ed a0 bd` for `\uD83D`). The rig sees the text's JSON and plain text in the adapter's UTF-8 header, where Java's encoder writes the half as `?`, and its NBT with the half's own bytes. Strict JSON, as vanilla reads its own files, refuses the escape.

**Calcite:** a `String` is UTF-8, which can't hold half a surrogate pair, so lenient JSON reads the escape as U+FFFD, the replacement character ([`src/json/strict.calx`](../../src/json/strict.calx), D170). Its JSON, its plain text and its NBT all carry that character (`ef bf bd`). Strict JSON refuses the escape as vanilla does (D2376).

**Why:** Calx's text is UTF-8 by its type, and no constructor makes a `String` of bytes that aren't. A pair, escaped as two halves together or as one code point, is kept whole and matches vanilla.

The `text` probe reaches it through a component's `text` field. Any other lenient read of text saved as JSON can meet it too, since a UTF-8 file can hold the six characters of the escape, as the data fix that turns an old world's JSON text into NBT does ([`src/datafix/text.calx`](../../src/datafix/text.calx)). An NBT string holding half a surrogate pair is read as `?` instead (D1937).
