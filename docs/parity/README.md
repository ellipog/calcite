# Parity with vanilla

What Phase 6 checked Calcite against, and what the rig's sessions run. The audit of 2026-11-30 compared vanilla 26.3's source with Calcite's code, area by area ([D1152](../decisions.md)): entities; items, combat, loot, advancements and menus; commands and data packs; world generation and storage; blocks and block entities; and the server, protocol and world-wide systems. Every gap it listed has been closed, so its lists are gone. A second audit (G6.4) and a session for each area's behaviour (G6.5) followed ([D1161](../decisions.md)), and Phase 6 passed on 2026-12-11.

| File | What it holds |
|---|---|
| [coverage.md](coverage.md) | Which vanilla behaviour some rig session runs, and what none did, by risk. Written by hand for 26.3, last updated on 2026-12-04 |
| [checklist.md](checklist.md) | Every entry of vanilla's own registries, data and mob AI against the sessions. Generated, so don't edit it |

Differences Calcite keeps on purpose are in [`rig/differences/`](../../rig/differences/README.md).

## Regenerating the checklist

`rig/runner/checklist.calx` reads the data generator's output, vanilla's command tree and the decompiled server for the version it names. No script decompiles the server: run Vineflower 1.12.0 by hand on the server jar in `oracle/work/versions/<version>/`, with its output in `oracle/decompiled/<version>/`, which stays out of the repo. Then:

```sh
calx oracle/datagen/datagen.calx --version 26.4.1
calx oracle/datagen/command_tree.calx --version 26.4.1
calx run --release rig/runner/checklist.calx
```
