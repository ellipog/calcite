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

The claim works as on [Providers](providers.md): it needs the `providers` capability and a target that is a dimension ID such as `minecraft:overworld`, or `*` for every dimension. It also needs `replace: true`, unless it wraps stages. The highest priority wins a dimension, and the operator can pin one in `plugins/overrides.toml`. Without `stages:`, the claim covers only the `terrain` stage, which fills the block states, and can't wrap.

`stages:` picks what the claim covers, as a mask: `1 << stage` for each [`WorldgenStage`](api/types.md#worldgenstage), 128 for the spawn position and 256 for structure lookup. `stages: 36` covers `terrain` and `features`. Leave out `replace: true` to wrap the chunk stages. With `stages:`, `@override` registers with `worldgen_claim` instead of `provider_claim`. `worldgen_claim` fails with `bad_argument` for an empty mask, an unknown bit or a target that isn't `*` or a namespaced ID, with `conflict` when the plugin already claims one of the stages for the target, and with `wrong_phase` after load.

**`complete` (1.132)**. Only `--render-generator` and `--check-generator` with a single plugin offer this stage. A live server returns `unsupported`. Makes one independent chunk starting from air, including its biomes and features. Calcite computes heightmaps. The tools skip vanilla initial spawning and compare entities supplied by the generator. `complete` requires `complete_worldgen`, a named dimension and replacement mode. It conflicts with claims of other chunk stages on that dimension, including wildcards, and with feature types. The spawn position (128) and structure lookup (256) go beside it, each with its own claim.

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

On a live server that claim fails and the plugin doesn't load, so use it in a plugin made for the tools. To preview the plugin you ship, register it by hand as under [When it runs](#when-it-runs): claim 512 when `has_feature(FEATURE_COMPLETE_WORLDGEN)` is true, and your usual stages otherwise.

Return `calcite.complete_chunk.biome_plane(columns)` for omitted air sections. Supply 16 registered biome IDs indexed by `4 * quart_z + quart_x`. Written sections use their own 64 IDs. Each covers 4 by 4 by 4 blocks. A failed call or invalid plane discards all writes. Make retries independent of order and never write across chunk boundaries. The whole chunk has the time budget of one stage, 500 ms by default.

## When it runs

Native libraries can generate terrain, whether you build them or the server does. A prebuilt one needs what any prebuilt native library does: with `require-trusted-plugins=true`, its ID in `trusted-plugins`. The server builds one from source with `compile-source-plugins=true` and the ID in `trusted-source-plugins`. A WASM provider needs none of these settings. On Calcite 1.0 and 1.1 a prebuilt native library can't generate terrain. Recordings keep committed terrain results; replay reads those results without calling the provider.

Without the feature `provider_claim` fails with `unsupported` and the plugin doesn't load. `@override` makes its claim while the plugin loads, whether the feature is there or not, so a provider that should be optional needs its own registration. One way is a plugin of its own for the provider. Another keeps one plugin: implement `Part` by hand, have its `part_target` call the generated provider's `part_target` only when `has_feature(FEATURE_WORLDGEN)` is true, and forward `part_call` to it.

An `initial_mobs` wrapper can keep or suppress vanilla spawning and add entities with `worldgen_add_entity`, but cannot inspect or rewrite vanilla's mobs. Vanilla spawning still runs after lighting; provider entities use the normal entity IDs and seeds. Replay uses the recorded spawn decision and entities.

In the stage mask, surface rules and carving form one stage, `surface_and_carvers`. Vanilla interleaves them, so they cannot be claimed separately. A wrapper that only forwards to vanilla must leave the chunk unchanged from vanilla.

Superflat and debug worlds run these stages too. There, vanilla gives a `terrain` wrapper the flat layers, or air in a debug world, and vanilla's `surface_and_carvers` changes nothing.

Spawn position and structure lookup are replace-only for now. A wrap mask that includes either operation returns `bad_argument`.

For `structure_starts`, a replacement returns an NBT list of saved-format structure starts via `invocation_output`. An invalid start rejects the entire result with a warning. Vanilla is used only if explicitly requested. Replay uses the recorded output without calling the provider, and starts reload unchanged from the saved world.

To remove selected starts before placement, wrap just this stage with `stages: 1`. This example asks the next layer for its starts with `Prune.call_next` and keeps every structure except mineshafts. A start describes a plan for this chunk. It does not confirm that any blocks were placed.

`/locate`, explorer maps, eyes of ender and dolphins ignore this filter. They can point to a structure start that never generates.

```calx
import calcite.{AbiError, STATUS_BUDGET_EXCEEDED, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.structure_filter.{StructureFilter}

@plugin(id: "cutstarts", api: "1.98")
pub struct Cutstarts {
    prune: Prune
}

@override("worldgen", target: "minecraft:overworld", stages: 1)
pub fn prune(ctx: WorldgenCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    let data = try Prune.call_next(ctx, op, input)
    let starts = match StructureFilter.read(stage, data.copy()) {
        ok(value) => value,
        err(e) => {
            if e.code == STATUS_BUDGET_EXCEEDED { return data }
            fail e
        },
    }
    return starts.retain(|start| start.structure != "minecraft:mineshaft")
}
```

`StructureFilter.read` expects standalone NBT with namespaced IDs, the current chunk coordinates and a nonempty list of pieces with six ordered integer coordinates in each `BB` array. It rejects malformed or duplicate entries, nesting beyond 64 containers and data over 2 MiB in either encoded size or the server’s NBT accounting. The server still checks registry and template references.

If either the encoded size or the accounted NBT size exceeds 2 MiB, the SDK returns `STATUS_BUDGET_EXCEEDED`. The same status applies when nesting exceeds 64 containers. The example skips filtering for the entire chunk and returns the next layer’s bytes unchanged. This preserves all its starts and lets generation continue. Other errors still fail the provider.

Use `len` and `get` to read a start’s structure ID, chunk coordinates, reference count and pieces with their IDs and inclusive bounds. `retain` preserves order and every byte of each kept start, including unknown fields. Keeping everything returns the original bytes. Removing everything returns an encoded empty list. An empty byte buffer would reuse the next layer’s result.

Calls run on several worker threads at once, so the provider must not keep state between them. Everything a chunk needs comes from the stage, the seed and the chunk's own sections. A call that fails or faults counts against the plugin's fault limit. Its chunk isn't sent or saved, and the server asks for it again. That holds for a wrapper that ignores a failed call below it too.

Once the plugin is disabled, no new chunks are generated in the dimensions it generates in until the server restarts with a plugin that works. Neither the next claim nor vanilla takes over, as their chunks wouldn't fit the rest of the world. Chunks that are already saved still load.

The world keeps which plugins generate each of its dimensions, with their versions and the order they run in, in `data/calcite/generators.dat` in its folder. The server saves it before it saves the first chunk and compares it at each start. A plugin that's new to the world is added. If it would replace one that already generated part of the world, the old one goes on, whatever their priorities. A world no plugin generates in has no such file.

The server doesn't start if new chunks might not match the saved ones: when a plugin in the file is gone, generates less than before, runs in another order or has a version that doesn't go on from the one kept there, or when `plugins/overrides.toml` picks another one. That goes for wrappers too. If a plugin opens such a world while the server runs, only that world stays closed.

To go on with the plugins that are installed now, put an empty file named `clear-generators` in the world's `data/calcite/` folder and start the server. It clears the list of every dimension, removes that file and keeps the old list beside the new one. You need this to switch to another generator, to take out a wrapper, and to start with a damaged list you have no copy of.

If a new version makes the same chunks from the same seed, name the versions it goes on from in `plugin.toml`:

```toml
[worldgen]
continues = ">=1.4, <2"
```

Without that, worlds the old version generated don't start with the new one, and `/plugin update` and `/update --plugins` leave it out if any world in the server's folder needs the old one. Going back to an older version counts as a change too: after `/plugin rollback`, the older version has to name the newer one, or the list has to be cleared.

If the plugin has settings that change its chunks, let the world keep them. While it loads, offer them with `worldgen_config_offer(dimension, config)`, as up to 64 KiB in a format of your own, for each dimension it generates in, or with `*` for those you don't name. In every worldgen call, read them with `worldgen_config()`. The world keeps the config the plugin first generates a dimension with, in the same file. For all dimensions and plugins together it keeps up to 8 MiB, and a world opened while the server runs stays closed if its config would go over that.

If the owner changes the plugin's settings later, that world goes on with the ones it has, so new chunks match, and the log says so at each start. Clearing the list, as above, has it take the new ones. The server compares the bytes, so offer the same bytes for the same settings. A new version of the plugin gets the config the old one offered, so only name a version in `continues` if you can read its config.

A tree can grow into the next chunk and affect what grows there later. To replay those changes in a fixed order, use `calcite.population` (API 1.46 or later). Offer `population_config(x, z, width, depth, origins)` with `worldgen_config_offer`. The first four numbers set a repeating grid of windows, in chunks. List each chunk to populate (an origin) once, relative to the window's lowest X and Z. Origins can also lie in the ring one chunk around the window.

In each call, get the window with `for_stage(ctx)` and call `window.run(terrain)` with a fresh `Populator` holding your own terrain and random stream. It calls `populate` for each origin in the saved order, with absolute chunk coordinates. Write only the requested chunk after it succeeds. Seed the stream from `worldgen_raw_seed()` and the window's `x` and `z`, since `worldgen_seed()` varies by chunk. With the raw seed alone, every window looks the same. Each request populates the whole window again, so keep windows small. The order is independent of where players go.

Windows share no writes, so a feature that crosses a window's edge can be cut off there. For an origin in the ring to do the same as in its own window, seed each origin from the raw seed and its own chunk coordinates, and don't let it depend on what other origins wrote.

[Maps of worlds and generators](../guide/maps.md) shows how to draw what a generator makes without a server, and how to check that it makes the same chunks every time.

## Noise

`calcite.noise` makes smooth random shapes for hills, caves and ore veins. This generator raises stone hills from four layers of simplex noise:

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.noise.{Scale, Simplex}

@plugin(id: "hills")
pub struct Hills {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// Hills up to 30 blocks above or below Y 64.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    var hills = try Simplex.octaves(try ctx.worldgen_raw_seed(), 4)
    hills.scale = Scale.all(1.0 / 200.0)
    var heights = List<i32>()
    for i in 0..256 {
        let x = f64(stage.chunk_x * 16 + i % 16)
        let z = f64(stage.chunk_z * 16 + i / 16)
        let hill = hills.at2(x, z, frequency: 2.0, amplitude: 0.5, normalized: true)
        heights.push(i32.saturate(64.0 + 30.0 * hill))
    }
    for y in stage.min_y / 16..6 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 {
            if y * 16 + i32.wrap(i / 256) < heights[i % 256] { section.states[i] = STONE }
        }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

There are two kinds. Simplex noise has tighter, steeper shapes, Perlin noise broader, gentler ones. Values go from -1 to 1, though Perlin noise can pass either end by 0.04. `Simplex.seeded(seed)` and `Perlin.seeded(seed)` are a single field each. `at1` to `at3` read the value at a point with one to three coordinates, and simplex noise has `at4` too.

`octaves` stacks up to 1024 separate fields and fails with `bad_argument` for more. The first counts in full. Each one after it has `frequency` times the frequency and `amplitude` times the weight of the one before. `normalized` divides the sum by the weights, which keeps it in the range of a single field. Without it, four layers at `amplitude: 0.5` can reach 1.875 times that range. `scale` multiplies the coordinates, each by a number of its own. At 1/200 the largest hills are about 200 blocks apart. Keep scaled coordinates within two billion of 0, in the last layer too, since values past that can be huge.

The same seed and coordinates give the same value in every chunk, and the server's random numbers aren't used. Start from `worldgen_raw_seed()`, since `worldgen_seed()` varies by chunk and would break the terrain at every chunk border. Use another seed for each shape, such as `seed.wrapping_add(1)` for caves. `unseeded()` is one fixed field that needs no seed. A stack can also hold one field several times, as in `Octaves<Perlin> { layers: [one; 4] }`, or a type of your own that implements `Noise`. For vanilla's own terrain noise, use [`worldgen_density`](#calls).

## Worker cache

Opt into `init` (3) with `provider_claim_ops(claim, 9)` at load, or `init` and `shutdown` (4) with mask `25`. Only chunk claims support this; spawn and locate are unchanged. `init` receives the raw seed, minimum Y, height and world ID. Return up to 64 KiB with `invocation_output`. Chunk stages read those bytes after the op ID in `invocation_input`. The host keeps the bytes immutable for that claim in each worker copy.

Build the same bytes from the same inputs. Don't keep state in native globals or WASM memory. The hooks have no chunk, stage RNG or server clock. A worker can rebuild its cache after going idle, and `shutdown` receives the bytes when the copy retires normally. Replay reads recorded terrain and runs neither hook.

## Feature types

A `"feature"` provider is a feature type of the plugin's, `Feature` in vanilla. The claim's target is the type's ID. A `worldgen/feature` file in the plugin's data pack, or in a world's, can then have that `type`, with whatever else the plugin wants in it, and placed features, biomes and `/place feature` use it as any other.

```calx
@override("feature", target: "slab:pillar", replace: true)
pub fn pillar(ctx: WorldgenCtx, _op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let (x, y, z) = (i32_le(input, 4), i32_le(input, 8), i32_le(input, 12))
    var rows = List<u8>()
    for up in 0..1 + try ctx.worldgen_random_next(2) {
        put_i32_le(mut rows, x)
        put_i32_le(mut rows, y + up)
        put_i32_le(mut rows, z)
        put_u32_le(mut rows, STONE)
    }
    try ctx.worldgen_blocks_write(rows)
    return [1]
}
```

It needs the `providers` capability and `replace: true`. `provider_claim` fails with `bad_argument` for `*` or a wrap, `unsupported` for one of vanilla's types, and `conflict` for a second claim on the same type. A type that two plugins claim goes to the one with the highest priority.

The input is the op ID, the origin's X, Y and Z, the world's lowest Y and its height, all little-endian 4-byte numbers, then the feature's file as JSON. Answer one byte, 1 where the feature placed anything. `/place feature` says it failed where it didn't.

The calls are `worldgen_random_next`, `worldgen_height`, `worldgen_blocks_read` and `worldgen_blocks_write`. They only work in these calls: in a chunk stage they fail with `wrong_phase`, and so do the chunk stage's calls here. The random is the one vanilla would give the feature, so what's placed after it depends on how much it draws. Draw the same for the same input. Several chunks place features at once, each on its own thread, so keep no state between calls.

A prebuilt native library can add feature types too. The server calls it from several threads at once, so its code has to be ready for that. A failed call leaves its chunk unmade, as in a chunk stage. A plugin with a feature type that's disabled stops new chunks in every dimension, whether or not its biomes use the type.

A replay of a recording calls the plugin again.

## Calls

Only a `WorldgenCtx` has these. Called through the ABI from another scope, they fail with `wrong_scope`. In a worldgen call that isn't a chunk stage, such as the `spawn_position` op, the chunk-stage calls fail with `wrong_phase`.

| Call | Returns | Rules and errors |
| --- | --- | --- |
| `worldgen_stage()` | A `StageInfo`: the world's handle, the dimension type, `chunk_x`, `chunk_z`, the world's `min_y` and `height`, and the `stage`. | |
| `worldgen_seed()` | A `u64` seed made from the world seed, the plugin's ID, the chunk and the stage, the same each time the chunk is generated. | |
| `worldgen_raw_seed()` | The original world seed (`i64`). Vanilla dimensions share it; dynamic worlds use the seed supplied to `world_create`. | |
| `worldgen_config()` | The plugin's config for the world being generated: the one the world keeps, or the one from `worldgen_config_offer`. | Empty if there is none. |
| `worldgen_section_read(section_y)` | A `ChunkSection`: 4096 block-state IDs at index `(y * 16 + z) * 16 + x`, 64 biome IDs, and the non-air count. `section_y` is the section's index, block Y divided by 16. | `bad_argument` for a section outside the world. |
| `worldgen_section_write(section_y, section)` | Nothing. The host recounts `non_air`. | `bad_argument` for a section outside the world or an unknown state or biome ID. `bad_layout` if `states` or `biomes` has the wrong length or `reserved` isn't 0. `wrong_phase` in `initial_mobs`. |
| `worldgen_heightmap_write(heightmap, heights)` | Nothing. | 256 little-endian `i32` first-free heights, in `z * 16 + x` order, between `min_y` and `min_y + height` inclusive. `bad_argument` for a heightmap there isn't, or a height outside that range. `bad_layout` if `heights` isn't 1024 bytes. `wrong_phase` in `initial_mobs`, `complete`. |
| `worldgen_add_entity(kind, at, nbt)` | Nothing. | The position must be inside the chunk. Extra NBT is empty or one unnamed compound without passengers. The host sets the type and position. `bad_argument` when a coordinate isn't finite or is past the world's limits, non-empty NBT isn't one compound, or the NBT has `Passengers`; `out_of_region` outside the chunk, or above or below the world; `bad_handle` for a handle that isn't an entity type; `bad_layout` for malformed NBT. |
| `worldgen_add_block_entity(pos, nbt)` | Nothing. | One unnamed compound with a known block entity `id`. The host uses the supplied position and keeps the result only if the finished terrain has a matching block there. `bad_layout` for malformed NBT; `bad_argument` when the NBT isn't one compound or `id` is missing, isn't an identifier or names no block entity; `out_of_region` outside the chunk, or above or below the world; `wrong_phase` in `initial_mobs`. |
| `worldgen_density(function, x, y, z)` | The density at a block. | Resolve the function in `REGISTRY_DENSITY_FUNCTION` with `id_resolve` during the stage. Sampling uses the generating dimension's seed and data packs, without consuming stage random draws. `bad_handle` for a handle that isn't a density function registry entry. `wrong_phase` when the stage has no density source. `bad_argument` if sampling fails. |

Read or write the whole stage with `worldgen_sections_read()` and `worldgen_sections_write(bytes)`. The buffer holds exactly `height / 16` consecutive `ChunkSection` records in little-endian order, bottom first. Use `ChunkSection.decode_all` and `ChunkSection.encode_all` to convert it. Reads include pending writes; a rejected bulk write does not replace any pending sections. `bad_layout` if `bytes` isn't `height / 16` records or a record has a non-zero `reserved`; `bad_argument` for an unknown state or biome ID; `wrong_phase` in `initial_mobs`.

Section, heightmap and entity effects are published only on success.

Where a feature type places a feature:

| Call | Returns | Rules and errors |
| --- | --- | --- |
| `worldgen_random_next(bits)` | The next `bits` bits of the feature's random, `BitRandomSource.next`. | `bad_argument` for a number of bits other than 1 to 32. |
| `worldgen_height(heightmap, x, z)` | One above the highest block the heightmap counts in the column, `getHeight`. | `bad_argument` for a heightmap there isn't. `out_of_region` past the 3 by 3 chunks around the one being decorated. |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | The states of a box, a little-endian `u32` each, by Y, then Z, then X. The largest `u32` where the feature may not write. | `bad_argument` for a box the wrong way round or more than 33 blocks a side. |
| `worldgen_blocks_write(blocks)` | Nothing. Puts states down as ores are: no heightmap or neighbour changes, and no block entity is made. | A row a block: X, Y, Z and the state. `bad_layout` if the bytes aren't a whole number of 16-byte rows. `bad_argument` for a row with an unknown block state. `out_of_region` where the feature may not write. |

`world_name` also works in a worldgen call, for the world in `StageInfo`. So do `block_info` and `block_shape`, from [What a block is like](worlds-and-blocks.md#what-a-block-is-like), though not in `init` or `shutdown`, where they return `wrong_phase`.

Reference: [worldgen](api/worldgen.md), [the `"worldgen"` and `"feature"` providers](api/providers.md).
