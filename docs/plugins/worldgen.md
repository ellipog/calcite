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

`stages:` picks what the claim covers, as a mask: `1 << stage` for each [`WorldgenStage`](api/types.md#worldgenstage), 128 for the spawn position, 256 for structure lookup, 4096 for biome lookup and 1024 for base heights. `stages: 36` covers `terrain` and `features`. Leave out `replace: true` to wrap the chunk stages. With `stages:`, `@override` registers with `worldgen_claim` instead of `provider_claim`. `worldgen_claim` fails with `bad_argument` for an empty mask, an unknown bit or a target that isn't `*` or a namespaced ID, with `conflict` when the plugin already claims one of the stages for the target, and with `wrong_phase` after load.

**`complete` (1.132)**. Only `--render-generator` and `--check-generator` with a single plugin offer this stage. A live server returns `unsupported`. Makes one independent chunk starting from air, including its biomes and features. Calcite computes heightmaps. The tools skip vanilla initial spawning and compare entities supplied by the generator. `complete` requires `complete_worldgen`, a named dimension and replacement mode. It conflicts with claims of other chunk stages on that dimension, including wildcards, and with feature types. The spawn position (128) and structure lookup (256) go beside it, each with its own claim.

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

On a live server that claim fails and the plugin doesn't load, so use it in a plugin made for the tools. To preview the plugin you ship, register it by hand as under [When it runs](#when-it-runs): claim 512 when `has_feature(FEATURE_COMPLETE_WORLDGEN)` is true, and your usual stages otherwise.

Return `calcite.complete_chunk.biome_plane(columns)` for omitted air sections. Supply 16 registered biome IDs indexed by `4 * quart_z + quart_x`. Written sections use their own 64 IDs. Each covers 4 by 4 by 4 blocks. A failed call or invalid plane discards all writes. Make retries independent of order and never write across chunk boundaries. The whole chunk has the time budget of one stage, 500 ms by default.

## When it runs

Native libraries can generate terrain, whether you build them or the server does. A prebuilt one needs what any prebuilt native library does: with `require-trusted-plugins=true`, its ID in `trusted-plugins`. The server builds one from source with `compile-source-plugins=true` and the ID in `trusted-source-plugins`. A WASM provider needs none of these settings. On Calcite 1.0 and 1.1 a prebuilt native library can't generate terrain. Recordings keep committed terrain results; replay reads those results without calling the provider.

Without the feature `provider_claim` fails with `unsupported` and the plugin doesn't load. `@override` makes its claim while the plugin loads, whether the feature is there or not, so a provider that should be optional needs its own registration. One way is a plugin of its own for the provider. Another keeps one plugin: implement `Part` by hand, have its `part_target` call the generated provider's `part_target` only when `has_feature(FEATURE_WORLDGEN)` is true, and forward `part_call` to it.

An `initial_mobs` wrapper can keep or suppress vanilla spawning and add entities with `worldgen_add_entity`, but cannot inspect or rewrite vanilla's mobs. Vanilla spawning still runs after lighting; provider entities use the normal entity IDs and seeds. Replay uses the recorded spawn decision and entities.

In the stage mask, surface rules and carving form one stage, `surface_and_carvers`, unless a plugin claims `carvers`. Then `surface_and_carvers` applies only the surface rules, and `carvers` runs after it. A wrapper that only forwards to vanilla must leave the chunk unchanged from vanilla.

Superflat and debug worlds run these stages too. There, vanilla gives a `terrain` wrapper the flat layers, or air in a debug world, and vanilla's `surface_and_carvers` changes nothing.

Spawn position, structure and biome lookup and base heights are replace-only. A wrap mask that includes one of them returns `bad_argument`.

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

## A whole generator

`@generator` makes the plugin the generator of a dimension. Vanilla makes nothing in the stages it names, and a stage that fails leaves the chunk ungenerated instead of falling back to vanilla. It registers with `worldgen_generator` while the plugin loads.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}
import calcite.kit.{Part}

@plugin(id: "plateau", api: "1.190")
pub struct Plateau {
    generator: Generate
    offer: Offer
}

const STONE: u32 = 1

// The height of the land, for new worlds to keep.
pub struct Offer {}

impl Part for Offer {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.worldgen_config_offer("minecraft:overworld", [80])
    }
}

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", stages: 173)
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

`Offer` gives the height to new worlds, and each world [keeps its own](#when-it-runs).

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
| 10 | 1024 | Base heights |
| 11 | 2048 | `carvers` |
| 12 | 4096 | `/locate biome` |

Vanilla makes the stages the mask leaves out. A `/locate` call that fails finds nothing.

Vanilla fits the structures it lays out to the ground. Claim base heights when the terrain isn't vanilla's, or villages end up at the heights vanilla's own land would have. `/place structure`, and `/locate structure` without a claim, still use vanilla's heights.

### Work that covers many chunks

Chunks generate in any order on several workers. Anything larger than a chunk, such as rivers or eroded mountains, has to come out the same whichever chunk asks first. Work it out for a fixed area from the seed and the area's position, then share it with `worldgen_cache_put`. The cache is only for speed and holds 256 MiB per plugin: a value can be dropped at any time, so equal keys must always give equal bytes. The first call to miss a key works its value out, and others that ask for it wait in `worldgen_cache_get` until it's kept or that call ends. So don't ask for a key whose value you won't keep.

A stage gets 500 ms, and the chunk that fills the cache can need more. Raise `worldgen-budget-ms` for the plugin in [`plugins/capabilities.toml`](capabilities-and-budgets.md): by default, five calls that run out within a minute disable the plugin, and a world whose generator is disabled makes no new chunks. A WASM build also gets only 2 million instructions for each millisecond of its budget, which heavy code can use up several times sooner.

`features` can also read and write the eight chunks around its own. The terrain and caves there are always finished, but their features may not be. In the other stages, use the cache or work out the neighbour's part again.

The [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) module has Perlin, simplex and cellular noise, octaves with ridges and billows, warping, splines, seeds and hashes, and `Grid`, a square of heights that can be shared through the cache. Results are the same on every platform and on WASM.

### Data kept with a chunk

`keep_with_chunk(ctx, record)` keeps a `@save(per: Owner.Chunk)` record while its chunk generates, from `terrain` on, and `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` reads it in a later stage. Once the chunk is in the world it's the chunk's saved record, and `T.of(ctx, chunk)` reads it from the `chunk_load` event on. Both functions are in `calcite.kit`.

[Eroded highlands](../../plugins/samples/worldgen_generator/README.md) is a whole overworld generator that uses all of this.

## In the running plugin

A provider runs in copies of the plugin, which know nothing of what the plugin has in memory. Where the generator is an object in the running plugin, as in one converted from Java, the plugin opens its world with [`world_open`](worlds-and-blocks.md) and names the stages it makes itself in `made`. The chunk workers then wait for the plugin.

| Call | Returns | Rules and errors |
| --- | --- | --- |
| `terrain_next()` | The next chunk that waits, as an NBT compound: its `id`, the world's `name`, `x`, `z`, `stage`, `min_y`, `height`, its `biomes` so far and, once vanilla has made something of it, its `blocks`. | `not_found` when none waits. |
| `terrain_make(id, blocks, biomes, again)` | Nothing. | Blocks and biomes go a section after the other in the form the [reference](api/world.md) gives, or are empty to stay as they are. Without `again` the plugin isn't asked for this stage of the world's other chunks. `bad_argument` for blocks or biomes that don't fit the world, and the chunk then still waits. |

`"terrain_wanted"` says that chunks wait. It runs on the server's thread and holds the tick up, so make a few and return: the server asks again at once while more wait. `without` names what vanilla leaves out: 1 for the noise, 2 for the surface, 4 for caves, 8 for features and what structures are built of, and 16 for the mobs a chunk comes with.

`chunk_load` can't wait for a chunk that waits for the same plugin, and returns 0. Make what waits, then load it again. Making it counts as waiting too, off the plugin's budgets, though one chunk can take no longer than a call may. A tick waits 15 seconds in all. Before the server's first tick that limit doesn't apply.

Only WASM plugins can do this, and native ones get `unsupported`. Neither `made` nor `without` is saved, so give them each time the world is opened.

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
| `worldgen_add_entity(kind, at, nbt)` | Nothing. | The position must be inside the chunk. Extra NBT is empty or one unnamed compound without passengers. The host sets the type and position. `bad_argument` when a coordinate isn't finite or is past the world's limits, non-empty NBT isn't one compound, or the NBT has `Passengers`; `out_of_region` outside the chunk, or above or below the world; `bad_handle` for a handle that isn't an entity type; `bad_layout` for malformed NBT. In `features`, a `worldgen_generator` claim may use the eight chunks around it too. In `structure_starts` and `biomes` it gets `wrong_phase`. |
| `worldgen_add_block_entity(pos, nbt)` | Nothing. | One unnamed compound with a known block entity `id`. The host uses the supplied position and keeps the result only if the finished terrain has a matching block there. `bad_layout` for malformed NBT; `bad_argument` when the NBT isn't one compound or `id` is missing, isn't an identifier or names no block entity; `out_of_region` outside the chunk, or above or below the world; `wrong_phase` in `initial_mobs`. In `features`, a `worldgen_generator` claim may use the eight chunks around it too. In `structure_starts` and `biomes` it gets `wrong_phase`. |
| `worldgen_density(function, x, y, z)` | The density at a block. | Resolve the function in `REGISTRY_DENSITY_FUNCTION` with `id_resolve` during the stage. Sampling uses the generating dimension's seed and data packs, without consuming stage random draws. `bad_handle` for a handle that isn't a density function registry entry. `wrong_phase` when the stage has no density source. `bad_argument` if sampling fails. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Bytes shared by the claim's workers in this world. A key has up to 64 bytes and a value up to 16 MiB. | `not_found` for a key that isn't there. Spawn and lookup calls don't wait. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | A block's state, or a section. | `out_of_region` outside the chunk, or in `features` outside the eight around it. |
| `worldgen_block_set(pos, state, flags)` | Nothing. | Works only in `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Nothing. The block or fluid ticks once the chunk is loaded. | |
| `worldgen_place_vanilla(parts)` | Nothing. Vanilla places the biomes' features, the structures' pieces or its carvers over the stage's result. | `conflict` for a part that has already run. `wrong_phase` for carvers outside `surface_and_carvers`, and the others outside `features`. |
| `worldgen_place_feature(id, pos, seed)` | Nothing. | Works only in `features`. `not_found` without such a feature. `budget_exceeded` once one stage of a chunk has 256 features and templates. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Nothing. | Works only in `features`. A missing template is a warning in the log. `budget_exceeded` once one stage of a chunk has 256 features and templates. |
| `worldgen_start_structure(structure, any_biome)` | Nothing. Vanilla lays the structure out. | Works only in `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | The plugin's data kept with a chunk, up to 64 KiB each. | `not_found` when there is none. `bad_layout` past 508 levels of NBT, and `wrong_phase` in `structure_starts`, `biomes` and `complete`. |

These answer for vanilla's own generator in the dimension, anywhere in the world, whatever a plugin has generated there: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` and `worldgen_sea_level`.

What a call in `features` places happens after it returns, in the order it asked, so the same call can't read it back. Writing a whole section drops the blocks set in it before.

All plugins share the 256 features and templates of a chunk's stage. If a wrap places some before `provider_call_next` and the plugins inside it place too many for the rest, that call returns `budget_exceeded` and their result is lost. Call it first, then place.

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
