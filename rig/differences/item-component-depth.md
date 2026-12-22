---
title: An item nests at most 64 deep in a packet
kind: exploit
cases:
  - item:component-depth
---

# An item nests at most 64 deep in a packet

**Vanilla:** `DataComponentPatch.STREAM_CODEC` (Vanilla 26.4) reads a component that holds an item, such as `use_remainder` or `container`, by calling itself, with no depth limit. `MobEffectInstance.STREAM_CODEC` reads an effect that hides another in the same way. An item nested deeply enough throws `StackOverflowError`, and the client that sent it is disconnected.

**Calcite:** `Streams` in [`src/registry/streams.calx`](../../src/registry/streams.calx) counts how many components and hidden effects deep it is, together, and fails past `MOST_NESTED`, 64, which disconnects the client that sent the item. [`src/test/nested_items.calx`](../../src/test/nested_items.calx) covers 64 levels, 65 and 100,000 of each.

**Why:** Calcite can't catch a stack overflow, so an item of about 5 KB from any player in creative mode ended the server. A release build overflowed between 500 and 1,000 levels and a debug build before 128. Nesting like that takes a modified client or a command. Items that commands make aren't limited here, but NBT's 512 levels bound them.

No rig probe sends an item nested past 64 deep, so `item:component-depth` names the case one would have.
