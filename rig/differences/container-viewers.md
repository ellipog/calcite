---
title: A chest's viewers are never counted below none
kind: bug
cases:
  - world:container-left-far
---

# A chest's viewers are never counted below none

**Vanilla:** a chest, trapped chest, barrel or ender chest recounts who has it open every 5 ticks while anyone does, `ContainerOpenersCounter.recheckOpeners`. A player taken far away with it open, as by `/tp` or a plugin, can be counted out by that before their own tick closes their menu. `decrementOpeners` then counts them out again, to -1. The next player to open it brings it to 0, so a chest's lid stays shut, and it opens as they close it. A barrel has no lid, and stays shut both times. Either stays that way until it's broken, the chunk is unloaded, or a second player opens it while the first has it open.

**Calcite:** `decrement` in `src/world/containers.calx` does nothing where no one's counted.

**Why:** no one counts on a lid that's the wrong way round. A plugin's teleport command meets it far more often than `/tp`, since it can move a player at any time.

No rig scene leaves a container this way yet, so `world:container-left-far` names the case one would have. The regression is `lids` in `src/test/plugin_travel.calx`.
