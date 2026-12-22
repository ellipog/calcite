---
title: World generation
description: Generating a dimension with a plugin, from its terrain alone to a whole generator.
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

The claim works as on [Providers](providers.md): it needs the `providers` capability and a target that is a dimension ID such as `minecraft:overworld`, or `*` for every dimension. It also needs `replace: true`, unless it wraps stages. The highest priority wins a dimension, and the operator can pin one in `plugins/overrides.toml`. Without `stages:`, the claim covers only the `terrain` stage, which fills the block states, and can't wrap.

`stages:` picks what the claim covers, as a mask: `1 << stage` for each [`WorldgenStage`](api/types.md#worldgenstage), 128 for the spawn position, 256 for structure lookup, 512 for biome lookup and 1024 for base heights. `stages: 36` covers `terrain` and `features`. Leave out `replace: true` to wrap the chunk stages. With `stages:`, `@override` registers with `worldgen_claim` instead of `provider_claim`. `worldgen_claim` fails with `bad_argument` for an empty mask, an unknown bit or a target that isn't `*` or a namespaced ID, with `conflict` when the plugin already claims one of the stages for the target, and with `wrong_phase` after load.

## When it runs

Native providers must be built from source by the server, with `compile-source-plugins=true` and the ID listed in `trusted-source-plugins`, not `trusted-plugins`. A prebuilt native library can't generate terrain. A WASM provider needs neither setting. Recordings keep committed terrain results; replay reads those results without calling the provider.

Without the feature `provider_claim` fails with `unsupported` and the plugin doesn't load. `@override` makes its claim while the plugin loads, whether the feature is there or not, so a provider that should be optional needs its own registration. One way is a plugin of its own for the provider. Another keeps one plugin: implement `Part` by hand, have its `part_target` call the generated provider's `part_target` only when `has_feature(FEATURE_WORLDGEN)` is true, and forward `part_call` to it.

An `initial_mobs` wrapper can keep or suppress vanilla spawning and add entities with `worldgen_add_entity`, but cannot inspect or rewrite vanilla's mobs. Vanilla spawning still runs after lighting; provider entities use the normal entity IDs and seeds. Replay uses the recorded spawn decision and entities.

In the stage mask, surface rules and carving form one stage, `surface_and_carvers`, unless a plugin claims `carvers`. Then `surface_and_carvers` applies only the surface rules, and `carvers` runs after it. A wrapper that only forwards to vanilla must leave the chunk unchanged from vanilla.

Spawn position, structure and biome lookup and base heights are replace-only. A wrap mask that includes one of them returns `bad_argument`.

For `structure_starts`, a replacement returns an NBT list of saved-format structure starts via `invocation_output`. An invalid start rejects the entire result with a warning. Vanilla is used only if explicitly requested. Replay uses the recorded output without calling the provider, and starts reload unchanged from the saved world.

Calls run on several worker threads at once, so the provider must not keep state between them. Everything a chunk needs comes from the stage, the seed and the chunk's own sections. A call that fails or faults counts against the plugin's fault limit, and once it's disabled the next claim or vanilla generates later chunks.

## A whole generator

`@generator` makes the plugin the generator of a dimension. Vanilla makes nothing in the stages it names, and a stage that fails leaves the chunk ungenerated instead of falling back to vanilla. It registers with `worldgen_generator` while the plugin loads.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}

@plugin(id: "plateau")
pub struct Plateau {
    generator: Generate
}

const STONE: u32 = 1

// The height of the land, which a world keeps from the day it's made.
pub fn settings(_ctx: GlobalCtx) -> List<u8> ! AbiError { return [80] }

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", version: "1", stages: 173, settings: "settings")
pub fn generate(ctx: WorldgenCtx, op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let top = i32((try ctx.worldgen_config())[0])
    if op != PROVIDER_WORLDGEN_OP_STAGE { return BlockPos { x: 0, y: top, z: 0 }.encode() }
    let info = try ctx.worldgen_stage()
    if info.stage == WORLDGEN_STAGE_TERRAIN {
        for y in info.min_y / 16..top / 16 {
            var section = try ctx.worldgen_section_read(y)
            for i in 0usize..4096 { section.states[i] = STONE }
            try ctx.worldgen_section_write(y, section)
        }
    }
    if info.stage == WORLDGEN_STAGE_FEATURES { try ctx.worldgen_place_vanilla(VANILLA_PART_FEATURES) }
    return []
}
```

`stages` adds together `1 << stage` for each stage and these operations:

| Bit | Value | What it covers |
| --- | --- | --- |
| 0 | 1 | `structure_starts` |
| 1 | 2 | `biomes` |
| 2 | 4 | `terrain` |
| 3 | 8 | `surface_and_carvers` |
| 5 | 32 | `features` |
| 6 | 64 | `initial_mobs` |
| 7 | 128 | The spawn position |
| 8 | 256 | `/locate structure` |
| 9 | 512 | `/locate biome` |
| 10 | 1024 | Base heights |
| 11 | 2048 | `carvers` |

Vanilla makes the stages the mask leaves out. If `initial_mobs` fails, the chunk is finished without its first mobs. A `/locate` call that fails finds nothing.

Vanilla fits the structures it lays out to the ground. Claim base heights when the terrain isn't vanilla's, or villages end up at the heights vanilla's own land would have. `/place structure`, and `/locate structure` without a claim, still use vanilla's heights.

### What a world remembers

A world saves its generator's plugin, `version`, stages and settings in `data/calcite/generator.dat` in the dimension's folder the first time it opens with one. An existing world gets the file too, and its old chunks stay as they are.

The server won't start if the plugin is missing or its `version` or stages differ from the file, as new chunks wouldn't match the old ones. Install the version the world was made with, or delete the file to accept the new one. The saved settings win over the plugin's, which `settings` gives only to a world without any, and a difference is logged.

Change `version` whenever the same seed and settings would make other chunks.

### Work that covers many chunks

Chunks generate in any order on several workers. Anything larger than a chunk, such as rivers or eroded mountains, has to come out the same whichever chunk asks first. Work it out for a fixed area from the seed and the area's position, then share it with `worldgen_cache_put`. The cache is only for speed and holds 256 MiB per plugin: a value can be dropped at any time, so equal keys must always give equal bytes. The first call to miss a key works its value out, and others that ask for it wait in `worldgen_cache_get` until it's kept or that call ends. So don't ask for a key whose value you won't keep.

A stage gets 500 ms, and the chunk that fills the cache can need more. Raise `worldgen-budget-ms` for the plugin in [`plugins/capabilities.toml`](capabilities-and-budgets.md): by default, five calls that run out within a minute disable the plugin, and a world whose generator is disabled makes no new chunks. A WASM build also gets only 2 million instructions for each millisecond of its budget, which heavy code can use up several times sooner.

`features` can also read and write the eight chunks around its own. The terrain and caves there are always finished, but their features may not be. In the other stages, use the cache or work out the neighbour's part again.

The [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) module has Perlin, simplex and cellular noise, octaves with ridges and billows, warping, splines, seeds and hashes, and `Grid`, a square of heights that can be shared through the cache. Results are the same on every platform and on WASM.

### Data kept with a chunk

`keep_with_chunk(ctx, record)` keeps a `@save(per: Owner.Chunk)` record while its chunk generates, from `terrain` on, and `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` reads it in a later stage. Once the chunk is in the world it's the chunk's saved record, and `T.of(ctx, chunk)` reads it from the `chunk_load` event on. Both functions are in `calcite.kit`.

[Eroded highlands](../../plugins/samples/worldgen_generator/README.md) is a whole overworld generator that uses all of this.

## Worker cache

Opt into `init` (3) with `provider_claim_ops(claim, 9)` at load, or `init` and `shutdown` (4) with mask `25`. Only chunk claims support this; spawn and locate are unchanged. `init` receives the raw seed, minimum Y, height and world ID. Return up to 64 KiB with `invocation_output`. Chunk stages read those bytes after the op ID in `invocation_input`. The host keeps the bytes immutable for that claim in each worker copy.

Build the same bytes from the same inputs. Don't keep state in native globals or WASM memory. The hooks have no chunk, stage RNG or server clock. A worker can rebuild its cache after going idle, and `shutdown` receives the bytes when the copy retires normally. Replay reads recorded terrain and runs neither hook.

## Calls

Only a `WorldgenCtx` has these. Called through the ABI from another scope, they fail with `wrong_scope`. In a worldgen call that isn't a chunk stage, such as the `spawn_position` op, the chunk-stage calls fail with `wrong_phase`.

| Call | Returns | Rules and errors |
| --- | --- | --- |
| `worldgen_stage()` | A `StageInfo`: the world's handle, the dimension type, `chunk_x`, `chunk_z`, the world's `min_y` and `height`, and the `stage`. | |
| `worldgen_seed()` | A `u64` seed made from the world seed, the plugin's ID, the chunk and the stage, the same each time the chunk is generated. | |
| `worldgen_raw_seed()` | The original world seed (`i64`). Vanilla dimensions share it; dynamic worlds use the seed supplied to `world_create`. | |
| `worldgen_section_read(section_y)` | A `ChunkSection`: 4096 block-state IDs at index `(y * 16 + z) * 16 + x`, 64 biome IDs, and the non-air count. `section_y` is the section's index, block Y divided by 16. | `bad_argument` for a section outside the world. |
| `worldgen_section_write(section_y, section)` | Nothing. The host recounts `non_air`. | `bad_argument` for a section outside the world or an unknown state or biome ID. `bad_layout` if `states` or `biomes` has the wrong length or `reserved` isn't 0. |
| `worldgen_heightmap_write(heightmap, heights)` | Nothing. | 256 little-endian `i32` first-free heights, in `z * 16 + x` order, between `min_y` and `min_y + height` inclusive. |
| `worldgen_add_entity(kind, at, nbt)` | Nothing. | The position must be inside the chunk. Extra NBT is empty or one unnamed compound without passengers. The host sets the type and position. |
| `worldgen_add_block_entity(pos, nbt)` | Nothing. | One unnamed compound with a known block entity `id`. The host uses the supplied position and keeps the result only if the finished terrain has a matching block there. |
| `worldgen_density(function, x, y, z)` | The density at a block. | Resolve the function in `REGISTRY_DENSITY_FUNCTION` with `id_resolve` during the stage. Sampling uses the generating dimension's seed and data packs, without consuming stage random draws. |
| `worldgen_config()` | The generator's settings in this world. | `unsupported` for a claim that isn't a `@generator`. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Bytes shared by the claim's workers in this world. A key has up to 64 bytes and a value up to 16 MiB. | `not_found` for a key that isn't there. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | A block's state, or a section. | `out_of_region` outside the chunk, or in `features` outside the eight around it. |
| `worldgen_block_set(pos, state, flags)` | Nothing. | Works only in `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Nothing. The block or fluid ticks once the chunk is loaded. | |
| `worldgen_place_vanilla(parts)` | Nothing. Vanilla places the biomes' features, the structures' pieces or its carvers over the stage's result. | `conflict` for a part that has already run. `wrong_phase` for carvers outside `surface_and_carvers`, and the others outside `features`. |
| `worldgen_place_feature(id, pos, seed)` | Nothing. | Works only in `features`. `not_found` without such a feature. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Nothing. | Works only in `features`. A missing template is a warning in the log. |
| `worldgen_start_structure(structure, any_biome)` | Nothing. Vanilla lays the structure out. | Works only in `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | The plugin's data kept with a chunk, up to 64 KiB each. | `not_found` when there is none. |

These answer for vanilla's own generator in the dimension, anywhere in the world, whatever a plugin has generated there: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` and `worldgen_sea_level`.

What a call in `features` places happens after it returns, in the order it asked, so the same call can't read it back. Writing a whole section drops the blocks set in it before.

Read or write the whole stage with `worldgen_sections_read()` and `worldgen_sections_write(bytes)`. The buffer holds exactly `height / 16` consecutive `ChunkSection` records in little-endian order, bottom first. Use `ChunkSection.decode_all` and `ChunkSection.encode_all` to convert it. Reads include pending writes; a rejected bulk write does not replace any pending sections.

Section, heightmap and entity effects are published only on success.

`world_name` also works in a worldgen call, for the world in `StageInfo`.

Reference: [worldgen](api/worldgen.md), [the `"worldgen"` provider](api/providers.md).
