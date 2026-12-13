---
title: World generation
description: Generating a dimension's terrain with a worldgen provider, a chunk section at a time.
---

# World generation

A `"worldgen"` provider generates terrain for a dimension. The server calls it on its chunk worker threads, once per chunk and stage, and the plugin reads and writes the chunk a 16x16x16 section at a time.

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "slab")
pub struct Slab {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// The overworld is solid stone up to Y 0 and air above.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    for y in stage.min_y / 16..0 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 { section.states[i] = STONE }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

The claim works as on [Providers](providers.md): it needs the `providers` capability, `replace: true`, and a target that is a dimension ID such as `minecraft:overworld`, or `*` for every dimension. The highest priority wins a dimension, and the operator can pin one in `plugins/overrides.toml`.

## When it runs

A plugin gets the `worldgen` feature, and its claim works, when all of these hold:

- It's a native plugin Calcite compiles from source against the SDK, which exports the worker table the host calls it through.
- It's listed in `trusted-source-plugins` and not in `trusted-plugins`. A plugin in `trusted-plugins` doesn't get it, even one compiled from source, and neither do prebuilt libraries or WASM plugins.
- The server isn't recording inputs or replaying a recording.

Without the feature `provider_claim` fails with `unsupported` and the plugin doesn't load. `@override` makes its claim while the plugin loads, whether the feature is there or not, so a provider that should be optional needs its own registration. One way is a plugin of its own for the provider. Another keeps one plugin: implement `Part` by hand, have its `part_target` call the generated provider's `part_target` only when `has_feature(FEATURE_WORLDGEN)` is true, and forward `part_call` to it.

The provider replaces vanilla's `terrain` stage, which fills the block states. Vanilla still runs the other stages: biomes before it, and surface rules, carvers, features and mobs after it. The host doesn't call the provider for those stages yet.

Calls run on several worker threads at once, so the provider must not keep state between them. Everything a chunk needs comes from the stage, the seed and the chunk's own sections. A call that fails or faults counts against the plugin's fault limit, and once it's disabled the next claim or vanilla generates later chunks.

## Calls

Only a `WorldgenCtx` has these. Called through the ABI from another scope, they fail with `wrong_scope`. In a worldgen call that isn't a chunk stage, such as the `spawn_position` op or a chunk storage op once the host makes those calls, `worldgen_stage`, `worldgen_seed` and the two section calls fail with `wrong_phase`.

| Call | Returns | Fails with |
| --- | --- | --- |
| `worldgen_stage()` | A `StageInfo`: the world's handle, the dimension type, `chunk_x`, `chunk_z`, the world's `min_y` and `height`, and the `stage`. | |
| `worldgen_seed()` | A `u64` seed made from the world seed, the plugin's ID, the chunk and the stage, the same each time the chunk is generated. | |
| `worldgen_section_read(section_y)` | A `ChunkSection`: 4096 block-state IDs at index `(y * 16 + z) * 16 + x`, 64 biome IDs, and the non-air count. `section_y` is the section's index, block Y divided by 16. | `bad_argument` for a section outside the world. |
| `worldgen_section_write(section_y, section)` | Nothing. The host recounts `non_air`. | `bad_argument` for a section outside the world or an unknown state or biome ID. `bad_layout` if `states` or `biomes` has the wrong length or `reserved` isn't 0. |
| `worldgen_heightmap_write(heightmap, heights)` | Nothing. | `unsupported`. |
| `worldgen_add_entity(kind, at, nbt)` | Nothing. | `unsupported`. |
| `worldgen_add_block_entity(pos, nbt)` | Nothing. | `unsupported`. |
| `worldgen_density(function, x, y, z)` | The density at a block. | `unsupported`. |

Not in the host yet: `worldgen_heightmap_write`, `worldgen_add_entity`, `worldgen_add_block_entity`, `worldgen_density`. They return `unsupported`.

`world_name` also works in a worldgen call, for the world in `StageInfo`.

Reference: [worldgen](api/worldgen.md), [the `"worldgen"` provider](api/providers.md).
