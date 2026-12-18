---
title: Random ticks and precipitation differ between opted-in split worlds and WHOLE
kind: feature
cases:
  - world:split-random-ticks
---

# Random ticks and precipitation differ between opted-in split worlds and WHOLE

**Vanilla:** The dimension ticks chunks in order using its level and block-position
random streams. Later chunks see terrain effects from earlier chunks.

**Calcite:** WHOLE keeps that behavior. With `--live-region-actors` and multiple
owners in a dimension, eligible chunks use streams seeded by world, dimension,
tick, and owner. Owners preserve chunk order within their turn and publish
staged edits in owner order. The coordinator then ticks the halo, unsupported,
and failed chunks. Plugins and RNG tapes keep the serial path.

**Why:** [D2486](../../docs/decisions.md) uses lent state as allowed by D52.
Different draws and publication order can change terrain and later events,
including packets and saved chunks. The same layout stays byte-identical across
worker counts and replay (D21). The `src/rig/live_bot_gate.calx` harness compares
the raw packets and saved files.
