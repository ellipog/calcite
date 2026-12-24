---
title: A world from Paper keeps its seed, game rules, weather, time and scheduled functions
kind: feature
cases:
  - world_folder:paper-settings
---

# A world from Paper keeps its seed, game rules, weather, time and scheduled functions

**Vanilla:** `LevelStorageSource.readExistingSavedData` and the server's `SavedDataStorage` read a world's settings from its own `data/minecraft/` only. Paper 26.4.1 keeps them in each dimension's `data/minecraft/`. So vanilla says "Unable to read or access the world gen settings file!", takes a random seed, and starts the rest afresh.

**Calcite:** where the world's own folder has none, they're read from the Overworld's, `dimensions/minecraft/overworld/data/minecraft/`, and a line says so. Where Paper saved the world last, which its mark in `level.dat` tells, the Overworld's are read even beside older ones of the world's own ([D2684](../../docs/decisions/D2684.md)). [`src/test/cal_3288.calx`](../../src/test/cal_3288.calx) covers this.

**Why:** a world can move from Paper to Calcite and back. With another seed its new chunks wouldn't match the ones beside them.

A world that never was in Paper has no such files in its Overworld's folder, so nothing changes for it. No rig probe opens a world from Paper, so `world_folder:paper-settings` names the case one would have.
