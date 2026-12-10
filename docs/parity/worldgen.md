# World generation and world storage: what Calcite lacks against vanilla 26.3

Checked against `oracle/decompiled/26.3/net/minecraft/` and the datagen output in `generated/26.3/datagen/data/minecraft/worldgen/` (240 features, 273 placed features, 52 structures, 21 structure sets, 245 template pools, 40 processor lists, 7 noise settings, 7 world presets, 9 flat presets). Paths are under `src/` unless they say otherwise. Only gaps are listed. These registries were checked and are complete, so they have no rows: placement modifiers (18), block predicates (16), rule tests (11), pos rule tests (3), block entity modifiers (4), block state providers (10), trunk placers (10), foliage placers (12), root placers (1), feature sizes (2), tree decorators (11), int, float and height providers, carvers (cave, canyon), density functions (all 26.3 types, blending included), material rules and conditions (16, ore veins included), aquifers, biome sources (fixed, multi_noise, checkerboard, the_end), structure types (16), structure piece types (56), processors (11), pool element types (5), pool alias bindings (3), structure placements (3), pools, placed features and processor lists written out where they're named, template block entities, region files, entity chunks and POI chunks.

| vanilla thing (class) | what Calcite lacks | where in Calcite (file:line, or "none") | rough size |
|---|---|---|---|
| **Features** | | | |
| **Dimension generators and presets** | | | |
| **Generation pipeline** | | | |
| **Chunk storage and upgrading old worlds** | | | |
