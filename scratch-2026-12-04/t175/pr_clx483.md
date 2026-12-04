`m.keep_order()` on a `JavaHashMap` or `JavaHashSet` makes loops and printing go in the order the keys went in. The keys already there come first, in Java's order. `m.forget_order()` goes back to Java's order, and `m.keeps_order()` says which order a table has.

This is for code where Java keeps a few entries in an array map, such as fastutil's `Reference2ObjectArrayMap`, and hands them on as a `HashMap`. Calcite needs it for item components: vanilla sends a stack's patch in the order it was set, but saves it in `CompoundTag`'s hash order.

- `insert` of a key that's there keeps its place, and `remove` takes a key out of the order.
- `copy()` and `clear` keep the mode. `==` ignores it, and a parallel loop goes in Java's order.
- The runtime's `cx_jtable` gets an `order` array: the count, the room, then the nodes. Its `len` becomes a `cx_u32`, so the struct stays 56 bytes. A table that doesn't keep its order pays one predictable branch per loop step and per new or removed key.
- New: `tests/maps/java_kept_order.calx`, and a section in `docs/reference/java-maps.md`.

Locally, `tests/maps`, `tests/parallel` and the java-maps and linked-maps docs pass in debug and release on Windows: 87 tests.

Fixes CLX-483
