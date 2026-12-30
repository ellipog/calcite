---
title: Live instances
description: Keeping a native plugin's memory from start to unload, changing worlds, entities and players at once on the server thread, and what to look out for.
---

# Live instances

A plugin with the `live` capability has one live instance: a value of the plugin's own that stays in memory between calls. The server calls it on the server thread, and what it changes with the `live_*` functions is changed at once, so the next line reads the new block, entity or stack. It's meant for mods with machines, networks or vehicles of their own, where one change leads to another within the tick.

Only native plugins built with the SDK of 1.22 or later can have one: `abi.live_call` needs the native part of the SDK. The server doesn't load any other plugin that's granted `live`.

## When to use one

| Use a live instance for | Use the ordinary API for |
| --- | --- |
| Blocks and entities whose state you keep as structs, and work out every tick. | Commands, chat, permissions, economy, protection and other plugins that react to an event and are done. |
| Changes that depend on what the change before them did, such as moving a stack through five containers in one tick. | Changes that can wait for the end of the call, with `block_set` or `blocks_write`. |
| Hooks the events don't have, such as any use of any block before the block does anything. | Cancelling or changing what players do, with [events](events.md) and their priorities. |
| Menus with slots of your own, and clients with your mod. | Chest menus and dialogs on vanilla clients, with [inventories](inventories.md). |

The ordinary API also does these better:

- A handler that fails changes nothing. A live call that fails has changed what it has changed.
- A handler has a tick budget, so a slow plugin is stopped. A live call can hold the server up for 5 seconds.
- Records kept with [`@save`](data-and-config.md) are saved for you. What a live instance has in memory is lost if it doesn't write it out.
- Handlers have the tick's other work go on around them where it can. During a live call the rest of the tick waits.
- The plugin can also be built as [WebAssembly](wasm.md).

A plugin with a live instance can still use most of the ordinary API: see [ordinary calls](#the-ordinary-api).

## Example

Using a crystal grows a column of glass on it, up to 8 blocks high, in one call. The instance remembers how many blocks it has grown since it started.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockUseCall, CALL_KIND_CALLBACK, CALL_KIND_LIVE, GlobalCtx, LIVE_CALL_START, LOG_LEVEL_ERROR, LOG_LEVEL_INFO, LiveCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT, World}
import calcite.abi
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "crystals", name: "Crystals", version: "0.1.0", api: "1.22")
pub struct Crystals {
    crystal: Crystal
}

pub struct Crystal {}

impl Part for Crystal {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.registry_register(REGISTRY_BLOCK, String("crystal"), try nbt(#"{shown: "minecraft:amethyst_block", hardness: 1.5f, item: "crystals:crystal", callbacks: ["use"]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("crystal"), try nbt(#"{block: "crystals:crystal", base: "minecraft:amethyst_block"}"#))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_LIVE and kind != CALL_KIND_CALLBACK { return none }
        return some(abi.live_call(token, kind, target, u32.wrap(data.len()), create))
    }
}

fn create() -> dyn abi.LiveInstance { return Grower {} }

/// Stays in memory between calls.
struct Grower {
    air: u32 = 0
    glass: u32 = 0
    grown: i32 = 0
}

impl abi.LiveInstance for Grower {
    fn call(mut self, ctx: u64, kind: u32, target: u64, input_len: u32) -> i32 {
        let c = LiveCtx { token: ctx }
        var input = List<u8>()
        if input_len > 0 {
            let n = abi.invocation_input(ctx, mut input)
            if n < 0 { return n }
        }
        match self.run(c, kind, target, input) {
            ok(handled) => if handled { return abi.invocation_output(ctx, [1]) },
            // A negative status is a fault, so a failed call is only logged.
            err(e) => if let err(_) = c.log(LOG_LEVEL_ERROR, "call {kind} {target}: {e.name()}") {},
        }
        return 0
    }
}

impl Grower {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) -> bool ! AbiError {
        if kind == CALL_KIND_LIVE {
            if u32.wrap(target) == LIVE_CALL_START {
                self.air = try c.block_state_resolve("minecraft:air")
                self.glass = try c.block_state_resolve("minecraft:glass")
            }
            return false
        }
        // The crystal lists one callback, `use`. The input starts with the callback's bit.
        let u = BlockUseCall.read(input, 4)
        let world = World { raw: u.world }
        for y in u.y + 1..u.y + 9 {
            if (try c.live_block_get(world, u.x, y, u.z)) != self.air { break }
            if try c.live_block_set(world, u.x, y, u.z, self.glass, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS) { self.grown += 1 }
        }
        try c.log(LOG_LEVEL_INFO, "{self.grown} blocks grown")
        return true
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

The [live showcase sample](../../plugins/samples/live_showcase/live_showcase.calx) goes further: a block with a block entity that ticks, saves its number, passes it to its neighbours and shows it to comparators.

## Capability and manifest

`plugins/<id>.toml`, or `plugin.toml` in a bundle, asks for `live`:

```toml
id = "crystals"
version = "0.1.0"
api_version = "1.22"
capabilities = ["live", "registries"]
```

`live` covers every `live_*` function. The other functions need their own capabilities as always: `registries` to register blocks and items, `modded_clients` for blocks and menus only a client with your mod knows and for payloads to it, `files` for `async_file`.

With `require-trusted-plugins=true`, the operator has to list the plugin in `trusted-plugins` or grant `live` ([capabilities](capabilities-and-budgets.md#capabilities)). Without the capability the plugin still loads, but the server never calls a live instance. To tell the operator, ask `has_capability(CAP_LIVE)` in `part_load`. `has_feature(FEATURE_LIVE)` says whether the server has live instances at all, which came with ABI 1.22.

`calx.toml` lets the package use the `calcite.abi` module, which has `LiveInstance` and `live_call`:

```toml
[package]
name = "crystals"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]
```

## The calls it gets

`abi.live_call` passes a call on to the instance and makes the instance with `create` at the first one. There are no attributes for live calls, so a part's `part_call` picks which kinds of call go there. It returns `none` for the rest, which then reach the plugin's other parts.

| Kind | Comes for | `live_*` functions |
| --- | --- | --- |
| `CALL_KIND_LIVE` | What the server tells every live instance, with a `LIVE_CALL_*` number as the target. | Yes |
| `CALL_KIND_CALLBACK` | The [callbacks](registries.md#callbacks) of the plugin's blocks, items and entity types, with the type's registry entry as the target. The input is the callback's bit as a little-endian `u32`, then its layout. | Yes |
| `CALL_KIND_COMMAND` | A command registered with the scope `live`. | Yes |
| `CALL_KIND_EVENT`, `CALL_KIND_TASK`, `CALL_KIND_MESSAGE`, `CALL_KIND_ASYNC` and the others | As in any plugin. The instance's memory is there, but the call is in the region or global scope. | No, `wrong_scope` |

Worldgen calls and raw packet frames (`CALL_KIND_FRAME`) run elsewhere and have no access to the instance. Don't pass them on.

A command goes to the live instance with the scope `"live"` in its [`command_spec`](commands-and-permissions.md): `command_spec([String("crystals")], [], -1, "", "live")`. The console and players can run it. `@command` can't do this.

### Live calls

| Call | When | Answer |
| --- | --- | --- |
| `LIVE_CALL_START` | The worlds are open, or the instance starts again. Always the first call. | |
| `LIVE_CALL_RELOAD` | The data packs were read again. Read tags and recipes anew. | |
| `LIVE_CALL_LEVEL_TICK` | A world's block entities have ticked. | |
| `LIVE_CALL_TICK_END` | Every world has ticked. | |
| `LIVE_CALL_CHUNK_LOAD`, `LIVE_CALL_CHUNK_UNLOAD` | A chunk with block entities of the plugin's is fully loaded, or no longer. | |
| `LIVE_CALL_CHUNK_WATCH` | A player's client is about to get such a chunk. | |
| `LIVE_CALL_SAVE`, `LIVE_CALL_STOP` | The server is about to save everything. After that `stop`, where the server stops or the plugin is reloaded. | |
| `LIVE_CALL_BLOCK_ENTITY_DATA` | The server put NBT into one of the plugin's block entities. | |
| `LIVE_CALL_BLOCK_ENTITY_READ` | The server is about to read one. | |
| `LIVE_CALL_BLOCK_FIT` | `/setblock`, `/fill` or a structure puts down a block with the `shape` callback. | The state it has there. |
| `LIVE_CALL_USE_BLOCK`, `LIVE_CALL_ITEM_USE_ON`, `LIVE_CALL_ITEM_USE`, `LIVE_CALL_USE_ENTITY`, `LIVE_CALL_ATTACK_BLOCK`, `LIVE_CALL_ATTACK_ENTITY` | A player's click, before anything comes of it. `use_block`, `item_use`, `use_entity` and the attacks come for any block, item and entity. `item_use_on` comes for the plugin's own items. Where it isn't handled, the server goes on with what the call left in the hand if it's still the same item, and does nothing more if it isn't. | The byte 1 if it's handled. `use_block` also takes 2, see the reference. |
| `LIVE_CALL_BLOCK_MINED`, `LIVE_CALL_ENTITY_HIT` | A player broke a block, or hit a living entity. | |
| `LIVE_CALL_PROJECTILE_HIT` | A projectile hit a block. Only where one of the plugin's blocks has the `projectile` callback. | |
| `LIVE_CALL_MENU_CLICK`, `LIVE_CALL_MENU_BUTTON`, `LIVE_CALL_MENU_CLOSE` | A player used a menu of the plugin's. | |
| `LIVE_CALL_PLAYER_JOIN`, `LIVE_CALL_PLAYER_LEAVE` | A player is in the world, or about to leave. | |
| `LIVE_CALL_PAYLOAD` | A client sent a payload on a channel in the plugin's namespace. | |
| `LIVE_CALL_ENTITY_LOAD`, `LIVE_CALL_ENTITY_UNLOAD`, `LIVE_CALL_ENTITY_SAVE`, `LIVE_CALL_ENTITY_SEEN`, `LIVE_CALL_ENTITY_DISMOUNT` | An entity of one of the plugin's types came, left, is about to be saved, came into a player's view or lost a rider. | For the last three, see [entities](#entities). |
| `LIVE_CALL_ENTITY_TICK`, `LIVE_CALL_ITEM_COME` | What `live_entity_watch` asked for. | |
| `LIVE_CALL_LIVING_DROPS` | A mob died. | The byte 1, then the stacks it drops in place of its own. |
| `LIVE_CALL_CONTAINER_READ`, `LIVE_CALL_CONTAINER_MAY`, `LIVE_CALL_CONTAINER_FITS`, `LIVE_CALL_CONTAINER_SET` | A hopper, dropper or crafter reaches one of the plugin's blocks. | See [containers](#containers-and-stacks). |
| `LIVE_CALL_MAP_MARK_CHECK` | A map was drawn anew where one of the plugin's marks is. | See [marks on maps](#marks-on-maps). |
| `LIVE_CALL_CRAFT` | A crafting grid is tried against a recipe type of the plugin's. | See [data packs](registries.md#in-a-data-pack). |

Each call's input is in the [reference](api/types.md#livecall). Inputs with a record in the SDK, such as `BlockUseCall` or `LiveMenuCall`, are read with its `read(input, at)`. Read the others with `u32_le` and `u64_le` from `std.bytes`. Where a plugin answers nothing, the server goes on as if it weren't there, so call `invocation_output` only where there's an answer. Where the answer starts with whether the plugin handled the call, that's one byte.

A chunk's input has 16 bytes for the world and the chunk, then 16 for each block entity:

```calx
fn places(input: List<u8>) -> List<(i32, i32, i32)> {
    var all = List<(i32, i32, i32)>()
    var at = 16usize
    while at + 16 <= input.len() {
        all.push((i32.wrap(u32_le(input, at)), i32.wrap(u32_le(input, at + 4)), i32.wrap(u32_le(input, at + 8))))
        at += 16
    }
    return all
}
```

## The life of an instance

1. **Load.** `part_load` runs in the ordinary heap, before any world is open. Register blocks, items, commands and channels here. Nothing it keeps in memory reaches the instance.
2. **Start.** Once the worlds are open the instance is made, and gets `start`. Then come `chunk_load` for each loaded chunk with block entities of the plugin's, `entity_load` for each entity of its types and `player_join` for each player.
3. **Running.** Ticks, callbacks and the rest.
4. **Stop.** The plugin's open menus are closed, with `menu_close` for each, so what a cursor holds there can go back to its player. `save` and then `stop` come after that, before the last save. The memory is freed with the server.

A pre-warmed `/restart` hands the world to a new process. The old instance gets `save` before that, not `stop`, and the new process starts one of its own. If the restart fails, the old instance goes on with all it has in memory. Players stay in the game, and those with the plugin's mod keep their channels and IDs. Everyone is configured again, a moment's loading screen, if what plugins register has changed, or what `pack_registry_send` sent.

`/plugin reload` replaces the instance. The old one gets `menu_close` for its open menus, `entity_save` for its entities, `save` and `stop`, as when the server stops. Then `on_unload` runs in the ordinary heap, without the instance. The new one gets the call with the kind `CALL_KIND_RELOAD` in the global scope if the part passes it on, then `start`, and `chunk_load`, `entity_load` and `player_join` for all there is, as after a restart. If the new version is refused after the old one stopped, the old one's memory is still there, and it gets `start` and the rest again. So clear everything at `start`. A plugin that registers blocks can only be reloaded where the [rules for reloading](reloading.md#when-its-refused) let it.

### Ticks

`level_tick` comes for each world in turn, right after its block entities ticked. It doesn't come while the ticks are frozen with `/tick freeze`, or in a world that has had nobody in it and nothing forcing chunks for 300 ticks. `tick_end` comes once every tick, frozen or not. Machines belong in `level_tick`. Sending what changed and picking up results of file reads belong in `tick_end`.

Not every chunk that's loaded ticks. `live_chunk_state` gives bits: 1 fully loaded, 2 its blocks tick, 4 its entities tick. Ask for 2 before a block entity does its work, as vanilla does.

`live_chunk_pause` has a chunk stand still, for an arena that waits or a claim nobody's in. Players still see it, walk in it and change it, and get off what stands still under them. Its entities, block entities, scheduled ticks and random ticks stop. No mobs spawn in it naturally or as patrols, phantoms, cats, sieges or wandering traders. Its own mobs don't despawn, but still count towards the mob caps. It applies from the world's next tick, and while it lasts, `live_chunk_state` includes bit 8, whichever plugin paused it. That bit can be set on a chunk that isn't loaded, so to know whether one is, test bit 1 and not whether the result is 0. To keep anything in a chunk from ticking, pause it before it loads.

Nothing in a paused chunk but players is pushed, by what bumps into it or by an explosion. A mob keeps its damage cooldown, so after one hit, others of the same strength do nothing until the chunk goes on. An item dropped there can't be picked up until then. Clients keep moving falling items and arrows by themselves, so players may see them fly on. A plugin can have at most 65,536 chunks of a world paused, loaded or not. `live_chunk_pause` returns `budget_exceeded` for one more.

Once a chunk goes on, its scheduled ticks and hoppers have as long left as they had, so redstone keeps its order and spacing. What's kept as a game time runs on meanwhile, such as the cooldowns of trial spawners and vaults. Other plugins' guards don't stop a pause. Pauses stay when a call fails and the instance starts anew, and through a reload, so resume at `stop` what the new version may not want paused. They aren't saved, so set them again at `start`.

### Chunks

`chunk_load` and `chunk_unload` come only for chunks that hold block entities of the plugin's. At `chunk_load`, read each with `live_block_entity_read`. Set again what isn't saved: the signals of `live_signal_set` and the boxes of `live_block_boxes`. At `chunk_unload`, write what changed and forget the block entities. During the call the block entities can still be read and written, but the chunk's blocks already give `not_found`.

A structure or machine longer than a chunk can be loaded in part. `live_block_get` and `live_blocks_read` give `not_found` for a chunk that isn't fully loaded. That isn't air: ask again when the chunk loads.

### Saving

Memory isn't saved. These are:

| What | Where |
| --- | --- |
| State of a block | Its block entity, with `live_block_entity_write` |
| State of an entity | On the entity, with `live_entity_keep` |
| A mark on a map | On the map, with `live_map_mark` |
| The plugin's own | A record with `data_write`, or a file with `async_file` |

Writing a block entity each tick is slow. Mark it as changed, and write it when it's asked for: at `save`, `stop`, `chunk_unload`, `chunk_watch` and `block_entity_read`. The last is what makes `/data get block` and `/clone` see the state as it is now.

A `data_write` counts only if the call it's in doesn't fail. The server cancels file operations that are still going as it stops, so don't leave a file to be written at `stop`.

### Faults

A call that panics or runs out of its budget is stopped, and the instance's memory is freed. What it had changed in the world with `live_*` functions stays. What it had asked of the ordinary API is dropped. Its open menus are closed. The next call makes a new instance and starts it as above, usually within the same tick, or in the next tick after a call that ran out of its budget. Events and tasks run in the instance too, so one of those that fails ends it just the same, and what it held is gone without a `save`.

A call that returns a negative status is a fault too, but the memory isn't freed: the same instance gets `start`, `chunk_load` and the rest again. So clear everything at `start`, or each block entity is there twice. Better, never return a negative status. Log the error and return 0, as the example does.

After 5 faults in 60 seconds the plugin is [disabled](capabilities-and-budgets.md#faults) until the server restarts. Its instance gets no `save` or `stop` then, as its calls no longer run: what it hadn't written into block entities, entities or records is lost. Its blocks stay, and do nothing. Its entities stay too, but those of a type `live_entity_spawn_data` was used for are no longer sent to clients that have its mod, unless they have them already or the payload was given without `when_seen` since the entity was loaded.

## What a change sets off

The server queues the callbacks of the plugin's blocks and calls them in order as the step that brought them about ends: a player's packet, a command, a scheduled tick. In a function each command is a step. A live call can't be made within another, so what the plugin's own changes set off waits as well. There are two ways to get it:

- Take it with `live_event` during the call, right after the change. It gives the first one that waits: 8 bytes of target, then the input as the callback would have it, and nothing when none is left. The worlds come in their order, and within one the oldest first. With 0 as the target it's a rider who left one of the plugin's entities, `LIVE_CALL_ENTITY_DISMOUNT`, then its input.
- Leave it. What wasn't taken comes as calls of its own once the call ends. A `fall_on` for a fall that hurts always comes that way, as the server waits for its answer.

`drops` comes before the block's `remove`, so the instance still has what it kept of the block entity, though the server's own is gone. Taken with `live_event` it isn't answered: drop the stacks yourself, with `live_item_spawn`. As a call of its own it's answered with them.

Taking them keeps vanilla's order: after `setBlock` in vanilla, the neighbours have been told already.

```calx
/// Sets a block, then deals with what that set off among the plugin's blocks.
fn set_block(c: LiveCtx, world: World, x: i32, y: i32, z: i32, state: u32) ! AbiError {
    _ = try c.live_block_set(world, x, y, z, state, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    var due = List<(u64, List<u8>)>()
    loop {
        let one = try c.live_event()
        if one.is_empty() { break }
        due.push((u64_le(one, 0), one[8..].copy()))
    }
    // Take them all before acting on any, since acting sets off more.
    for (target, input) in due { try happened(c, target, input) }
}
```

Either way the block may be another by then, or gone, so look before acting on it. An entity a callback names may have gone in the same tick, and then can't be read.

A chain of callbacks that set each other off stops after 512 in a world, with a warning in the log.

Callbacks come only for what the block's definition lists in `callbacks`. A block without `neighbor` there is never told of its neighbours.

These also come after the call that brought them about: `entity_load` and `entity_unload` of entities it added or removed, `menu_close` of a menu that something else closed, `living_drops` of a mob it killed. `live_menu_close` and what `live_block_entity_write` writes aren't told back to the plugin.

## Blocks

Positions are three `i32`s after the world's handle. Worlds come with most calls. `live_worlds` lists them, and `world_by_name("minecraft:overworld")` finds one.

| Function | Does |
| --- | --- |
| `live_block_get`, `live_blocks_read` | Read one state, or a box of up to 4,096. |
| `live_block_set` | Sets a state as vanilla's `setBlock`, with `BLOCK_UPDATE_*` flags. Gives false where nothing changed. |
| `live_block_break` | Breaks a block with its particles, sound and, if asked, its drops. |
| `live_block_update` | Tells neighbours, comparators or clients that a block changed, by a `LIVE_UPDATE_*`. |
| `live_block_shape`, `live_survives` | What a state would become beside another, and whether it could stand at a place. |
| `live_block_boxes` | Gives one block collision and outline boxes of its own, where its definition has `own_shape`. Where its state's `collision` is empty they're only its outline, and things still pass through it. |
| `live_signal`, `live_signal_set` | Read a redstone signal, and set those one of the plugin's blocks gives. |
| `live_tick_schedule`, `live_fluid_tick` | Schedule a tick of the block or fluid at a place, a block's at most 72,000 ticks ahead. |
| `live_block_entity_read`, `live_block_entity_write`, `live_block_entity_client` | A block entity's saved data, and what clients get of it. |
| `live_sign_editor`, `live_sign_editor_set` | Read, reserve or release a loaded sign for editing. A reservation opens no screen and lasts in memory only. Submitting text still goes through the server's checks. The editor opens when the player clicks the sign, or when the plugin sends the packet with `raw_packets`. |
| `live_chunk_state`, `live_chunk_watchers` | How far a chunk is loaded, and who sees it. |
| `live_chunk_pause` | Has a chunk stand still, or go on. |
| `live_drops`, `live_tree` | What a block would drop, and what a sapling would grow into. |
| `live_block_projectile` | Has a vanilla block react to a projectile. |
| `live_block_placed` | Does what a block does once it's been placed, such as a bed's other half. Call it after `live_block_set`. |

`live_block_set` with the state that's there already does nothing. Another state of the same block keeps the block entity and doesn't call `remove`, but `place` does come, as vanilla's `onPlace` does. So check in `place` whether you know the block already, or pass `BLOCK_UPDATE_SKIP_ON_PLACE`.

When `remove` comes with `BLOCK_PLACE_FLAG_SKIP_SIDE_EFFECTS` in its call's `moved`, drop nothing of what the block entity held. `/setblock`, `/fill`, `/clone` and pistons take blocks away like that, except with `destroy`, and so does `live_block_set` with `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`.

The signals of `live_signal_set` replace those of the block's state. `weak` and `strong` have 4 bits for each side, side 0 (down) in the lowest, and `analog` is what a comparator reads, 0 to 15 or -1 for nothing. For the comparator to look at the block at all, its definition needs `analog: 1b`. The function tells nobody: call `live_block_update` with `LIVE_UPDATE_NEIGHBORS` or `LIVE_UPDATE_COMPARATORS` afterwards.

### Block entities

A block names its block entity type in `block_entity`, and the type names the block in `blocks`. The server makes and removes the block entity with the block, so there's nothing to create. The instance keeps its own struct for each, by world and position.

`live_block_entity_write` takes the saved data and what clients get, each a nameless binary NBT compound. Empty bytes leave that part as it was. Each write replaces the whole compound, so write all of it. With `send`, everyone who sees the chunk gets the client part now.

```calx
/// Saves a machine, and shows it to those who see it.
fn write_machine(c: LiveCtx, world: World, x: i32, y: i32, z: i32, heat: i32, lit: bool) ! AbiError {
    try c.live_block_entity_write(world, x, y, z, try nbt("\{heat: {heat}\}"), try nbt("\{lit: {lit}\}"), true)
}
```

Commands, structures and items put NBT into a block entity without asking. `block_entity_data` says so, with the data after 24 bytes of world, position and state. It comes after `place`, but `/setblock` and `/fill` with `strict` leave `place` out, so take in a block entity you don't know there too. Another plugin's `live_block_entity_write` says so too since API 1.173, and its `live_block_entity_read` asks with `block_entity_read` first. So a plugin that moves blocks takes along what you keep in memory.

### Spawners

From API 1.158 on, read a loaded spawner with `LiveSpawner.read` (`live_spawner`) or a loaded spawner minecart with `read_cart` (`live_cart_spawner`). `player_in_range` checks for an eligible player. `spawner_blocks_work` gives the separate game rule. This example raises a short countdown to 200 ticks and leaves a pending reset alone.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, World}
import calcite.spawners.{LiveSpawner}

pub fn slow_spawner(ctx: LiveCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    var spawner = try LiveSpawner.read(ctx, world, pos)
    if spawner.settings.delay >= 0 and spawner.settings.delay < 200 {
        spawner.settings.delay = 200
    }
    return try spawner.edit(ctx, world, pos)
}
```

Use `edit` (`live_spawner_edit`) or `edit_cart` (`live_cart_spawner_edit`) on the same target. Both send only changed numbers and return false if nothing changes. If you changed `next_spawn` or `potentials`, `edit` fails with `bad_argument`.

`LiveSpawner.reset` (`live_spawner_reset`) and `reset_cart` (`live_cart_spawner_reset`) set the delay immediately. A reset draws the next spawn if any weight is positive and sends event 1 without trying to spawn. A guard can refuse an edit or reset with `conflict`. A cart that another region ticks gives `conflict` too, even when you only read it. A target that isn't loaded or isn't a spawner gives `not_found`.

`LiveTrialSpawner.read` (`live_trial_spawner`) is read-only. Both `normal` and `ominous` give the effective `rules`, their `source` and any saved `key`. `TrialSource.Missing` means a reload took the entry away while the block was loaded, so the fallback rules apply. A name that didn't exist when the block loaded reads as `Default`. A later version can add sources, which read as `Other`. `can_spawn` checks only difficulty and game rules. All three reads give `budget_exceeded` for more than 1 MiB of data.

## Entities

| Function | Does |
| --- | --- |
| `live_entities`, `live_entity` | The entities in a box, by `LIVE_ENTITIES_*` kinds, or one, as a `LiveEntity`. |
| `live_entity_by_uuid`, `live_entity_numbered` | Find one by UUID, or by the network ID a client's packet names. |
| `live_player_hook`, `live_hook_pull` | Find the player's hook, then pull on the line without reeling in. A pull with nothing hooked returns false. |
| `live_hook_retrieve` | Reel in that cast with the rod in hand 0 or 1. This handles the catch and returns the durability cost. Apply any wear yourself. It can never cast another line. It plays no sound. |
| `live_hook_state`, `live_hook_timer_set`, `live_hook_restart`, `live_hook_edit` | Read a cast, change how long until a fish comes, bites or gets away, have it wait for a fish anew, or choose what its later waits are drawn from. See [fishing casts](entities.md#fishing-casts). |
| `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit` | Read a projectile, edit an arrow in place or check a possible target. |
| `live_entity_spawn`, `live_item_spawn`, `live_entity_remove` | Add one, drop a stack, take one away. |
| `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_level` | Put it somewhere, move it as far as blocks let it, set its velocity, take it to another world. |
| `live_entity_set` | Sets one number of it, by a `LIVE_FIELD_*`: health in half hearts, fire in ticks, fall distance in blocks and so on. |
| `live_entity_get` | Reads `LIVE_FIELD_FISHING_MAX_DISTANCE` on a fishing hook, one of the motion fields below or [what a mob is doing](entities.md#mob-states). For other values see `live_entity` and `live_entity_read`. |
| `live_mob_link`, `live_mob_link_set` | The entity a mob keeps to or is after: what a frog's tongue goes for, the llama ahead or behind in a caravan, the fish a school follows, a mob's target, whom each of a wither's heads is after. |
| `live_mob_spot`, `live_mob_spot_set` | The block a mob keeps in mind: an allay's jukebox, where a bat flies, a dolphin's treasure. [Mob states](entities.md#mob-states) has types for these. |
| `live_entity_read`, `live_entity_write` | Its saved data, read and merged as `/data` does. Slower than the others. |
| `live_entity_kept`, `live_entity_keep` | The plugin's own data on an entity, any entity, saved with it. |
| `live_entity_hurt`, `live_entity_attacked`, `live_entity_effect`, `live_entity_event`, `live_entity_swing` | Hurt it, do what follows from an attack, give or take an effect, send its event to clients, swing its arm. |
| `live_entity_sounds` | `EntitySounds.read(ctx, who)` in `calcite.sounds` reads the configured sounds even for a silent entity. Pass a damage type as the last argument to check its hurt sound. `fall(5)` chooses the larger fall sound. |
| `live_entity_hurt_animation` | Shows the hit immediately without damage. Takes the same arguments as `entity_hurt_animation`. |
| `live_entity_ride`, `live_entity_riders`, `live_entity_seat`, `live_entity_held` | Riding, who rides, where a rider sits. |
| `live_raider`, `live_raider_join`, `live_raider_leave` | Check `raid_status` before using the raid ID. Leave one raid before joining another. Pass false to `live_raider_leave` to keep a raid nearby from taking the raider back. A protection rule at the raider or the raid center can refuse the change. |
| `live_raids`, `live_raid_heroes`, `live_raid_set` | The raids of a world, who fought in one, and its omen level or number of waves. `Raids` in `calcite.raids` finds one by ID or by place. A protection rule at the raid center can refuse a change. |
| `live_entity_stack`, `live_entity_stack_set` | What it holds, wears or is, by a `LIVE_SLOT_*`. `LIVE_SLOT_ITEM` reads or replaces the whole stack, including its components. A frame or a small or large fireball takes one item. Clearing a fireball restores a fire charge. Clearing the pickup stack of an arrow or trident restores its default. An item display keeps its other settings. This slot never opens a vehicle inventory. Before 1.93 it reached only dropped items and plugin types. Others give `bad_argument`, and so do other thrown items. A trident in flight keeps the loyalty and glint it was thrown with. |
| `live_entity_slot`, `live_entity_client`, `live_entity_spawn_data`, `live_entity_extra` | What clients are told of it: synced values, data as they start to see it, a spawn packet of the mod's own, synced values on entities that aren't the plugin's. |
| `live_entity_box`, `live_entity_through`, `live_entity_block_effects` | Its box, a block it goes through, and what the blocks it's in do to it. |
| `live_entity_watch` | Asks for `entity_load`, `entity_unload` and `entity_tick` of vanilla's entities of a type, or for `item_come`. |
| `live_watchers` | The players who see it. |
| `live_collide`, `live_clip`, `live_clip_hits` | How far a box can move, and what a line meets. |

`live_clip` still returns a single `LiveHit`. `live_clip_hits` returns a `LiveRayHit` for each contact, with `fluid` set to 0 for a block or 1 for a fluid. A cell can give both hits, nearer first. The block comes first on an exact tie. Disabling fluids leaves the same block hits as before. The line keeps its endpoints and skips unavailable cells.

`Ray.directed` takes a start, a nonzero direction and a finite reach in blocks. `Ray.first_block` passes each block or fluid contact to your predicate as a `LiveRayHit` and returns the first match as `LiveRayHit?`. The `first_water` example ignores blocks, even walls.

`Ray.first` also tests the boxes returned by `live_entities` with the requested mask. It reads both lists before running either predicate. A start inside an entity box gives the starting point and no face. A zero-length line gives no target. Set `padding` from 0 to 4096 to expand only the entity boxes.

The result can be `RayTarget.Block(LiveRayHit)`, `RayTarget.Fluid(LiveRayHit)` or `RayTarget.Entity`. An entity wins only if it is closer than the accepted block or fluid by more than `1e-7` blocks. When casting from a player’s eyes, exclude that player as `aim` does.

`inside` is 1 when the shape contains the point one thousandth along the original line. That point stays in the result. For ranking only, `Ray.first` counts this contact at distance zero if the start lies in the hit cell. The cell includes its lower bounds and excludes its upper bounds.

```calx
import calcite.{AbiError, LIVE_CLIP_FLUID_WATER, LIVE_ENTITIES_LIVING, LIVE_ENTITIES_PLAYERS, LiveCtx, LiveRayHit, Player, Vec3, World}
import calcite.rays.{Ray, RayTarget}

pub fn first_water(ctx: LiveCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    return try ray.first_block(ctx, world, |hit| hit.fluid == 1)
}

pub fn aim(ctx: LiveCtx, player: Player, look: Vec3) -> RayTarget? ! AbiError {
    let me = try ctx.live_player(player)
    let eye = Vec3 { x: me.x, y: me.eye_y, z: me.z }
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    let kinds = LIVE_ENTITIES_LIVING | LIVE_ENTITIES_PLAYERS
    return try ray.first(ctx, World { raw: me.world }, kinds, |_| true, |other| other.entity != me.entity)
}
```

`source` identifies the `SoundSource` volume control. A zombie has its own `step`. When `step` is absent, check `step_from_block`. For a player it is `true`, so the block underfoot determines the sound. For a bee it is `false`, so there is no usual footstep. Only mobs have `volume` and `ambient_interval`. The interval is in ticks. A mannequin has neither field.

`ambient` follows the entity’s current state. A drowned in water gives `minecraft:entity.drowned.ambient_water`. If playback would choose at random, the query gives the usual call. It changes no state and uses no random numbers. A skeleton horse gives `minecraft:entity.skeleton_horse.swim` for `swim`. A valid dragon part has the basic swim and splash sounds, without the dragon’s own calls.

Since API 1.130, `ctx.live_entity_get(e, LIVE_FIELD_AIR_DRAG)` gives the fraction of vertical speed kept in air. `LIVE_FIELD_DEFAULT_GRAVITY` is in blocks per tick squared and includes current attribute modifiers. A minecart has 0.04, or 0.005 in water, and squids always have 0.08. `LIVE_FIELD_GRAVITY` is the same number, or 0 while gravity is turned off. These read-only values precede effects such as slow falling and cannot predict the next velocity.

The three fields work on mobs, armor stands, dropped items, experience orbs, primed TNT, falling blocks, boats, minecarts, arrows, tridents and ordinary thrown projectiles including llama spit. Other entities, including players, fireballs, rockets, fishing hooks and custom types, return `unsupported`. Check for `stale_handle` after removal.

For a swing of your choice, `live_entity_swing_animation(entity, hand, kind, duration, to_self)` takes the same arguments as `entity_swing` and acts immediately. The first half of a swing blocks another one. An item that disables swinging in a player's hand also blocks it. `live_entity_swing` still uses a six-tick whack.

An entity type of the plugin's is [registered](registries.md#what-can-be-registered) at load. Its state is kept as a block entity's is: a struct in memory, and `live_entity_keep` for what lasts. At `entity_unload` it's too late to keep anything. Either keep it as it changes, or answer `entity_save` with the NBT to keep, which comes right before the entity is saved or read.

```calx
/// Puts a cart of the plugin's at a place, with what it carries kept on it.
fn add_cart(c: LiveCtx, kind: RegistryEntry, world: World, x: f64, y: f64, z: f64, load: i32) -> Entity ! AbiError {
    let cart = try c.live_entity_spawn(world, kind, Location { world: world.raw, x: x, y: y, z: z, yaw: 0.0f32, pitch: 0.0f32 }, [])
    try c.live_entity_keep(cart, try nbt("\{load: {load}\}"))
    return cart
}
```

Handles stay valid while the entity is in its world. One that goes to another world is another entity with another handle there, which `live_entity_level` gives. Players keep theirs. Once an entity is gone, `live_entity` gives `not_found` and `live_entity_get` gives `stale_handle`. That's no error, just something to check each time.

`entity_dismount` lets the plugin put a rider down: answer a `Vec3`, or nothing for the server's place. `entity_seen` comes only for entities whose `live_entity_spawn_data` asked for it with `when_seen`, and is answered with the payload for that player. Clients are sent an entity of the plugin's types only after its `entity_load`, so what's set there reaches them in time, for one `/summon` added too.

### Projectiles

Use `calcite.projectiles` in a native instance with `live`. `ProjectileState.read` gives you the family, optional owner UUID and flight flags. A family that a later server adds comes as `Other` with its number. An owner UUID can be all zeros. Fields that do not apply are `none`. Signed counters keep their stored values. On arrows and tridents, `grounded_ticks` counts toward despawning and can reset.

This example raises a spectral arrow’s glow duration to 120 ticks if the target is eligible now. The change stays with the arrow even if it hits something else.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.projectiles.{ArrowEdit, ProjectileState}

pub fn prepare_spectral_arrow(ctx: LiveCtx, projectile: Entity, target: Entity) -> bool ! AbiError {
    let state = try ProjectileState.read(ctx, projectile)
    let ticks = state.glow_ticks else return false
    if ticks >= 120 { return false }
    let allowed = try ProjectileState.can_hit(ctx, projectile, target)
    if not allowed { return false }
    let edit = ArrowEdit { glow_ticks: some(120) }
    return try edit.apply(ctx, projectile)
}
```

`ProjectileState.can_hit` checks the owner, vehicle, team, previous contacts and dragon parts. It triggers no hit or event and grants no permission. Range, protection and damage are separate checks. `projectile_hit_entity` still queues a hit request.

Use `ArrowEdit` on ordinary and spectral arrows. Set at least one field. `pickup` takes 0 (never), 1 (allowed) or 2 (creative only). `critical` is a boolean, `pierce` runs from 0 to 127 and `base_damage` must be finite and between 0 and 2147483647 inclusive. Only spectral arrows accept `glow_ticks`, at least 0.

`apply` validates the whole edit and preserves motion and contact history. It returns true for a change and false for equivalent values. A later plugin error leaves the change in place. An invalid handle gives `bad_handle`, a missing entity `stale_handle`, a remote entity or another world `out_of_region`, a wrong kind or invalid edit `bad_argument` and a paused contact `conflict`.

## Players

| Function | Does |
| --- | --- |
| `live_player` | Position, reach, game mode, selected slot, food, levels and flags, as a `LivePlayer`. |
| `live_player_stack`, `live_player_stacks`, `live_player_stack_set`, `live_player_give` | Their inventory, slots 0 to 40. |
| `live_player_cooldown`, `live_player_using` | An item's cooldown, and holding down use. |
| `live_player_stack_cooldown` | The stack's `use_cooldown` group, or its item ID when it has no group. |
| `live_player_grant`, `live_player_stat_add`, `live_player_stat_value` | Give an advancement's criterion, add to a statistic, read one. |
| `live_player_revoke` | Take back an advancement's criterion, or all of them. [`calcite.advancements`](players.md#advancements) reads them with their times. |
| `live_player_stat_edit` | Correct a statistic without changing scores. |
| `live_may_build`, `live_may_build_as`, `live_may_use` | Whether spawn protection, the world border and other plugins' guards let them, or someone who isn't online, change a block, and whether their game mode does. |
| `live_guarded` | Whether other plugins' guards let the plugin itself change what's at a position. |

A player has two handles: their own, which `live_player` takes, and that of their entity, `LivePlayer.entity`, which the entity functions take. Before the plugin changes a block for a player where vanilla wouldn't have asked already, call `live_may_build` and `live_may_use`. The server checks neither for `live_block_set`. What another plugin guards against plugins with `world_guards_set` stays as it is, though: changing a block, an entity or a container there gives `conflict`, or false from `live_block_set` and `live_block_break`, and `live_act` does nothing. The plugin's own entities and block entities there can still be changed, but not added.

A plugin that moves something takes it in one call and gives it in another, and only the first may be refused: a machine at the edge of a guarded place would copy a chest there with all it holds, or an item lying there every tick. So ask `live_guarded` about each position before anything is taken or given, and treat what's guarded as not there. It gives 2 where the plugin may change nothing, 1 where only other positions are guarded, and 0 where nothing in the world is, so one question is enough then.

Of other plugins' events, `"entity_damage"` and `"entity_heal"` fire during a live call, and their handlers can change or cancel what it does to a player or a mob. When they cancel a hit, `live_entity_hurt` gives false, and there's no push, no `entity_hit` and no drops. Guards come first: a hit they refuse asks nobody. The plugin's own handlers of the two events don't run during its live calls, and neither do those of a plugin whose service the call is in, or whose handler of an event it fired. An entity of a plugin's type never fires them, and gets its `hurt` callback as always. What the handlers change applies after the live call, except what they give the player being hit. They can't load chunks or create worlds then, and their time counts as the live call's. `live_explode_with_source` and `live_explode_at` fire `"explosion"` during a live call. The calling plugin's own handlers don't run, and time spent in the other handlers counts toward the live call.

The click calls come before the server has done anything with the click. Answering 1 means it's done: no block is used, no item is placed, and no other plugin's live instance is asked. Answer it only for clicks that are yours.

### Player statistics

`StatisticKind.Mined` counts blocks. `Crafted`, `Used`, `Broken`, `PickedUp` and `Dropped` count items. `Killed` and `KilledBy` count entity types. `from_entry` checks the registry even when a block and an item share a name.

```calx
import calcite.{AbiError, LiveCtx, Player, RegistryEntry}
import calcite.statistics.{StatisticKind}

pub fn award_uses(ctx: LiveCtx, player: Player, item: RegistryEntry) -> i32 ! AbiError {
    let uses = try StatisticKind.Used.from_entry(ctx, item)
    try uses.award(ctx, player, 2)
    return try uses.value(ctx, player)
}
```

Use `named` with a short or namespaced ID. For built-in counters use a name only, as in `StatisticKind.Custom.named("jump")`. The server checks the name on each read or award. An unknown name gives `not_found`. A known statistic starts at zero.

`award` adds one by default. A zero or negative amount gives `bad_argument`. The server caps the count at `2147483647` and updates matching scoreboard objectives as usual.

Use `set_count`, `increase` or `decrease` to correct a count. Each returns the new value. An optional expected count includes changes already earned this tick. A mismatch gives `conflict`. Adding or subtracting requires a positive amount. A result outside 0 through 2147483647 gives `bad_argument`. Neither failure changes the count.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.statistics.{StatisticKind}

pub fn undo_jump(ctx: LiveCtx, player: Player, displayed: i32) -> i32 ! AbiError {
    let jumps = StatisticKind.Custom.named("jump")
    return try jumps.decrease(ctx, player, expected: some(displayed))
}
```

`add_objective` creates a scoreboard objective for a built-in statistic. Pass `none` for the default title. An existing objective stays as it is and gives `false`. Awards and resets affect the score. Corrections leave it alone. It may follow another statistic. A new one stays after the plugin is gone, so put the plugin's ID in its name.

## Containers and stacks

A stack is its item's runtime ID as a little-endian `u32`, the count as a little-endian `i32`, then its components as nameless NBT where it has any. No bytes are an empty stack. An item's runtime ID is the low 32 bits of the handle that `id_resolve(REGISTRY_ITEM, ...)` gives.

| Function | Does |
| --- | --- |
| `live_container`, `live_container_read`, `live_container_set` | A chest, furnace or other container at a position: how many slots it has, what's in them, setting one. |
| `live_container_side`, `live_container_may` | The slots a side reaches, and whether a stack may go in or out. |
| `live_storage_read`, `live_storage_move` | Another plugin's resource storage behind a side, as Fabric's Transfer API's `Storage<T>` reads it: item, fluid or energy views, and inserting or extracting up to an amount, or only finding how much would move. |
| `live_stack_encode`, `live_stack_decode`, `live_stack_json` | A stack as packets write it, read from a packet, or read from a recipe's JSON. |
| `live_item`, `live_item_info`, `live_burn_time` | An item's default components, the block it places and whether it goes in container items, and how long it burns. |
| `live_fluid_info` | What a fluid is like in a world, as `calcite.fluids.FluidInfo`: its translation key, block, bucket, flow and physics. |
| `live_craft` | What a crafting grid makes. |
| `live_craft_preview` | Pass a flat list of live stacks in row order to `calcite.crafting.preview(ctx, world, width, height, grid)`. It returns `recipe`, `result`, the `matrix` after one craft and `overflow` for items that did not fit, each with its `slot`. It moves nothing and runs no player events. It's a craft in a player's grid or a crafting table: a crafter ejects everything a recipe returns, and never makes a recipe marked `player_only`. |
| `live_station_preview` | In `calcite.stations`, use `cooking` with a `Cooker` from `calcite.recipes`, `brewing` for a bottle and reagent, `stonecutting` for all choices in menu order or `smithing` for a template, base and addition. Pass live stack bytes. Use `[]` for a missing template or addition. Cooking, brewing and smithing return `none` when no recipe matches. Check the match’s `result` too. Applying the same trim twice matches but produces no item. |
| `live_act`, `live_dispense` | Use a stack as a player would without a player, or as a dispenser would. |

For hoppers, droppers and crafters to reach the plugin's own block, its definition has `container: 1b` and the instance answers three calls: `container_read` with the byte 1 and the slots the side reaches, `container_may` with whether a stack may go in or out, and `container_set` takes the slot's new stack. Answer `container_fits` too, with the byte 1 and every slot a stack may go into that has room for it: that's one call for all slots in place of a `container_may` for each, and all a hopper over a full container makes. Another plugin's live instance reaches it too only if the definition also has `container_shared: 1b`; without that key its calls give `not_found` and its instance isn't asked, while hoppers still work.

The live instances of other plugins reach the block through the `live_container` functions as well, and their calls come as a hopper's do, with 6 as the side where they ask through none. An answer can't look into the containers of a third plugin: that gives `not_found`, as does a container of the plugin's own. `budget_exceeded` means the tick's time for other plugins was used up and the owner wasn't asked, so try again in a later tick. `service_failed` means it was asked and failed. A plugin whose `api_version` is below 1.138 gets `not_found` for both. Owners should check first and write last: after `service_failed` from `live_container_set` the stack may have been stored all the same. The allowance to put something after the tick's time is up is for storages only, not for containers. Reaching another plugin's containers is from plugin API 1.64. An older server gives `not_found` there, so a caller that supports one should check first that `ctx.abi_version()` is at least `0x10040`, which is 1.64.

For another plugin's live instance to reach the plugin's resource storage, the block's definition has `storage: 1b` and the instance answers two calls, `storage_read` and `storage_move`, as Fabric's Transfer API reads a `Storage<T>` and inserts or extracts. The kind is a `StorageKind`: item, fluid or energy. A variant is empty for no resource, and always for energy; otherwise it is the resource's runtime ID as a little-endian `u32` followed, where it has components, by a nameless binary NBT compound. A view is its variant with its length before it as a little-endian `u32`, then its amount and capacity as little-endian `i64`s. Amounts are item counts, fluid droplets (81000 to a bucket), or energy units. `storage_read` answers nothing where the block has no storage of that kind at that side, else the byte 1 and each view the side reaches, with its length before it as a little-endian `u32`. `storage_move` takes the kind, the most to move, `take`, `simulate` and the variant, and answers the amount moved, or that would move, as a little-endian `i64`; with `simulate` it changes nothing. A block without `storage` gives `not_found` and isn't asked. Compare components as NBT and not byte by byte, as their keys come in any order. Without components there's no compound, and an empty one isn't valid.

The live instances of other plugins reach the storage through `live_storage_read` and `live_storage_move`, with 6 as the side where they name none and a `StorageKind`. A real move (`simulate` false) on a guarded block gives `conflict` before the owner is asked; reads and simulate don't. An answer can't look into a third plugin's storage: that gives `not_found`, as does a storage of the plugin's own. `budget_exceeded` means the tick's time for other plugins was used up and the owner wasn't asked, so try again in a later tick. `service_failed` means it was asked and failed. Owners should check first and write last: after `service_failed` from a real `live_storage_move` the resource may have moved all the same, and there is no transaction to undo it. Reaching another plugin's storage is from plugin API 1.69; a caller that supports older servers should check first that `abi_version()` is at least `0x10045` (1.69).

A plugin that reaches another plugin's storage can use `calcite.transfer` in place of the bytes. `ItemStorage`, `FluidStorage` and `EnergyStorage` name a block and a side, and `views`, `insert` and `extract` take and give typed values. Compare variants with `same`, as their components come in any order. To move something from one storage to another, `move_to` tries both ends first and puts back what the other doesn't take:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.transfer.{FluidStorage, FluidVariant}

fn pour(ctx: LiveCtx, tank: FluidStorage, into: FluidStorage, fluid: FluidVariant, most: i64) -> i64 ! AbiError {
    let moved = try tank.move_to(ctx, into, fluid, most)
    return moved.amount
}
```

`amount` is what arrived. `unconfirmed` is what neither end answers for: where the target's plugin fails, it may have stored the resource, so it isn't put back, which could double it. The resource is lost where taking it used up nearly all the time the hang watchdog leaves, since then neither end can be asked again. That's likeliest in `start` or with a low `crash-hang-seconds`. It gives `conflict` where another plugin guards either end, before anything moves. Simulating alone doesn't see a guard, so ask `guarded` where you use `extract` and `insert` yourself. `calcite.energy` does the same for energy in the shape of Team Reborn Energy.

`slot(n)` narrows a storage down to one of its slots or tanks, counted from 0 as `views` lists them: `tank.slot(1).move_to(...)`. Without `calcite.transfer` that's `live_storage_slot_move`. Its owner answers `storage_slot_move` too for that, or the byte 0 where its storage has no slots to reach. Then it's `unsupported`, as it is when simulating where the owner doesn't answer at all. What the target doesn't take after all goes back into the same slot, so where nothing can be put into that slot, it stays `unconfirmed`.

Items can hold something too, such as a tank or a battery. Their definition has `storage: 1b` then, and the instance answers `item_storage_read` and `item_storage_move`. Another plugin uses `HeldItems`, `HeldFluids` or `HeldEnergy` from `calcite.transfer` with a stack of one: `fill_from(ctx, tank, ...)` fills it from a block's storage, and `empty_into(ctx, tank, ...)` empties it into one. When they return, the block has already changed, but the item only in `stack`. So use them only with an item that's the plugin's to change, and put `stack` back in its slot right after: otherwise what moved is there twice, or lost. `stack` can be another item then, or empty, so have a place for whatever comes back. The items of a larger stack go one by one. This is from plugin API 1.172.

## Menus

`live_menu_open(player, menu, title)` opens a menu and gives its window number. `menu` is any menu type: vanilla's, such as `generic_9x1` from `REGISTRY_MENU`, works for every client. A type of the plugin's own needs a client with the mod, and is `unsupported` for others. With an empty title the server sends nothing, for a plugin that opens the screen with a payload of its own.

The server shows what it's told and keeps no slots itself:

| Function | Does |
| --- | --- |
| `live_menu_slots` | Says what's in every slot, the player's own 36 included, and on the cursor. The client gets what differs. |
| `live_menu_slot` | Sends one slot. |
| `live_menu_number` | Sends one of the menu's numbers, such as a progress bar's. |
| `live_menu_close` | Closes it, without `menu_close`. |

Every click comes as `menu_click` with a `LiveMenuCall`: the slot, the button and the kind of click, a `LIVE_MENU_INPUT_*`. The plugin moves the stacks, puts those of the player into their inventory with `live_player_stack_set`, and sends `live_menu_slots` again. The server has checked that the menu is the one they have open and that they're alive and not a spectator. Check the rest: that the slot exists, that the button fits, that they're still near and that the block is still there. Send `live_menu_slots` after a click you refuse too, since the client has moved the stack on its side.

## Clients with the mod

A client says which channels it knows. What it sends on a channel in the plugin's namespace, such as `crystals:grow` for the plugin `crystals`, comes as `LIVE_CALL_PAYLOAD` without registering the channel: the player's handle, the channel with its length before it, then the data. The bytes come from the client, so check every length and number in them, and that the player may do what they ask.

To send one, register the channel at load with `channel_register`, then:

```calx
/// Sends a payload to a player's client.
fn send(c: LiveCtx, player: Player, channel: String, data: List<u8>) ! AbiError {
    let now = try c.live_player(player)
    try c.custom_payload_send(Connection { raw: now.connection }, channel, data)
}
```

Both need `modded_clients`. It goes out once the call ends. If the call removes an entity after sending it, it goes out before the removal, so the client still has the entity. For everyone who sees a block or an entity, use `live_chunk_watchers` and `live_watchers`. [Raw packets and modded clients](raw-packets.md) has the registry IDs a client with the mod needs, and what vanilla clients are shown instead.

## The world around

| Function | Does |
| --- | --- |
| `live_worlds`, `live_world` | The open worlds, and one's time, weather, height, difficulty and flags. |
| `live_light`, `live_biome` | Light and biome at a position. |
| `live_environment`, `live_environment_at` | `calcite.environment.dimension(ctx, world)`, `calcite.environment.at(ctx, world, pos)`. Read the rules of a dimension or include the biome at a block. Use the head of a bed. The rules for sleeping and setting spawn can differ. The read makes no rolls and loads no chunks. |
| `live_sound`, `live_particles`, `live_level_event`, `live_destroy_progress` | Sounds, particles, level events and cracks, for the players near. |
| `live_game_event`, `live_explode` | Tell sculk sensors, set off an explosion. |
| `live_minecart_explode` | Sets off a TNT minecart. The damage is credited to `igniter`, or with `none` to whoever lit the cart. `speed` is in blocks per tick, or `-1.0` for the cart's own horizontal speed. With `tnt_explodes` off, the call returns false and removes only primed carts. Damage handlers can run, but the call does not fire a nested `explosion` event. |
| `live_explode_with_source` | Requires a source entity and a loaded center chunk. With `LIVE_EXPLODE_FLAG_INCLUDE_SOURCE` in `flags` the blast can hurt and push that entity too. Either way, other plugins can change the power, spare blocks or cancel the blast in `explosion`. The event's `entities` lists the source if the blast can hit it, but no other players. Returns false if the blast didn't go off, usually because it was cancelled. `live_explode` spares the source and doesn't fire `explosion` during the call. |
| `live_explode_at` | Sets off a blast without a source entity. The center chunk must be loaded. In `explosion`, `source` is an empty string and `actor` is absent. Other plugins can change the power, spare blocks or cancel the blast. Returns `false` on cancellation and `true` if the blast went off, even if it hit nothing. |
| `live_loot` | Rolls a loot table. |
| `live_portal_exit` | Where a nether portal leads. |
| `live_scores`, `live_score_set`, `live_objective_add` | Scoreboard objectives. |
| `live_score_triggerable`, `live_score_set_triggerable` | Check or allow one use of `/trigger`. Unlocking creates a missing score at zero. The value, display name and number format of an existing score stay the same. A successful command locks the score again. |
| `live_team`, `live_team_of`, `live_team_entry` | Read a team by name or entry, or get an entity's scoreboard entry. |
| `live_team_members`, `live_team_edit`, `live_team_move` | List members, edit settings or move entries together. |
| `live_objective`, `live_objective_edit` | Read or edit one objective on the main scoreboard. |
| `live_score`, `live_score_edit`, `live_score_reset` | Read, edit or remove one holder’s score. |
| `live_text_resolve` | Fills in the scores, selectors and NBT in a text. |
| `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data` | A map's place and scale, and the plugin's marks on it. |

In a live call, `calcite.explosions.explode(ctx, at, power, blocks)` takes a `Location`, power from 0 to 128 as `f32` and a `LIVE_EXPLOSION_*` mode as `u32`. It returns whether the blast went off. The remaining arguments default to `fire = false, source = none, include_source = false, damage = ""`. Pass `some(entity)` as `source` to use `live_explode_with_source`. Without a source, `include_source` set to `true` gives `bad_argument`.

For primed TNT, an arrow, a thrown projectile or a fireball, pass `require_owner: true` as the last argument to `explode`. The current owner must be a live player, mob or armor stand loaded in the same world. The owner gets credit for the damage and the direct source stays the same. The wrong entity type or world gives `bad_argument`. A missing owner gives `not_found`. Either error prevents the blast. There's no fallback. `include_source` separately controls whether the blast can hit the source.

In a region handler for `explosion`, `calcite.explosions.spare_blocks(ctx, mut event, spared)` takes a `List<BlockPos>`. It removes matching positions from the current `blocks` list and returns the number removed as `usize`. Changing `power` recalculates the affected blocks and discards edits to the list. Another plugin can do that before or after your handler, so the number doesn’t guarantee that the blocks survive. For a place that must stay whole, use [`world_guards_set`](api/world.md#world_guards_set).

From API 1.97 on, a vibration from `live_particles` can follow a moving entity. Set `destination` to `{type:'minecraft:entity',source_entity:[I;1,2,3,4]}` with its UUID, and give `arrival_in_ticks` a positive integer. It goes to the target's feet. Set `y_offset` in the destination for a point above them, such as 1.62 for a standing player's eyes. The target must be in this world. Only players tracking it and the target player can see the particle, even with `far` or `only`.

`live_portal_exit` may have to load chunks, which can't happen during a call. The first time it gives `conflict`, and the same call gives the answer from the end of that tick on, for 100 ticks. So keep the wish, and ask again next tick.

### Scoreboard teams

The live calls work on existing teams. You can read their changes right away. Ordinary calls to create, remove or format a team or assign a player stay queued.

`LiveTeam.named` looks up the exact name. `LiveTeam.of` gives `none` for an entry without a team. In that case `live_team_of` returns zero bytes. A team's `key` pairs its name with a positive serial. Get a fresh key after a restart or if the team is recreated.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.teams.{LiveTeam, TeamEdit, move_members}

pub fn move_to_team(ctx: LiveCtx, holder: String, name: String) -> i32 ! AbiError {
    let target = try LiveTeam.named(ctx, name)
    let current = try LiveTeam.of(ctx, holder)
    let source = if let team = current { some(team.key.copy()) } else { none }
    return try move_members(ctx, [holder.copy()], source, some(target.key.copy()))
}

pub fn disable_friendly_fire(ctx: LiveCtx, name: String) -> bool ! AbiError {
    let team = try LiveTeam.named(ctx, name)
    return try team.key.edit(ctx, TeamEdit { friendly_fire: some(false) })
}
```

`key.members(ctx)` reads the whole roster. `key.edit` leaves omitted settings alone and returns true only when something changes.

`move_members` checks all 1 to 256 distinct entries before moving any. Pass `none` as the source for unassigned entries or as the destination to leave. A changed membership or serial gives `conflict`.

`LiveTeam.names(ctx)` lists every team with API 1.171. `LiveTeam.all(ctx)` reads the teams whose names aren't empty and fit the 128-byte UTF-8 limit of `live_team`. `key.add(ctx, holders)` puts any number of entries on the team, off the teams they were on. If one of them is on a team with a longer name, it moves nobody and gives `budget_exceeded`. `key.take_off(ctx, holders)` removes those who are on it and ignores the rest. Both return how many entries moved. They move up to 256 at a time, so an error can leave some moved. `key.all_members(ctx)` reads a team of any size, past the limits of `members`.

Names can use 128 UTF-8 bytes and entries 1,024 each. A snapshot or edit can use 256 KiB. A roster read returns up to 4,096 entries. Each list can use 1 MiB. Going over a limit gives `budget_exceeded`. A larger team can still be edited and take more members, up to 1 MiB for its name, settings and members together.

### Block effects

A `BlockCue` uses `live_level_event` to show an effect without changing the world. Its `BlockData` can differ from the block at `pos`.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, Player, World}
import calcite.block_cues.{BlockCue}
import calcite.block_data.{BlockData}

pub fn preview_log(ctx: LiveCtx, world: World, pos: BlockPos, player: Player) ! AbiError {
    let state = try BlockData.parse(ctx, "minecraft:oak_log[axis=x]")
    try BlockCue.broken(state, silent: true).send(ctx, world, pos, some(player))
}
```

This shows breaking particles to players less than 64 blocks away in the same world, except `player`. Omit `silent` to include the sound. Omit `some(player)` to include everyone nearby. Send `BlockCue.brush_complete(state)` and `BlockCue.bone_meal()` the same way. Both have a sound too. Bone meal's particles depend on the block the client has at `pos`: it must be water or a block that bone meal works on. The packet can represent `pos.y` from -2048 to 2047.

### Objectives and scores

Use `calcite.live_scores` in a native `LiveCtx` with `live` for the persistent main scoreboard. `LiveObjective.named` takes a snapshot, whose `key` reads and changes the objective and its scores. `score` reads just one entry and returns `none` if it is missing. Read again to see changes. The positive `serial` lasts only for this server run. A missing objective gives `not_found` and a replacement under the same name gives `conflict`.

This hides the number on a writable `points` objective. `edit_score` compares the value first and `create_score` requires the score to be absent. If the number is already blank, the example returns false.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{LiveObjective, ScoreEdit}
import calcite.scoreboards.{ScoreFormat}

pub fn blank_score(ctx: LiveCtx, holder: String) -> bool ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    let blank = ScoreEdit { format: some(ScoreFormat.Blank) }
    if let current = try points.score(ctx, holder) {
        return try points.edit_score(ctx, holder, current.value, blank)
    }
    return try points.create_score(ctx, holder, 0, blank)
}
```

`edit` takes an `ObjectiveEdit`. `edit_score` and `create_score` take a `ScoreEdit`. Both validate the whole edit first and return true only for a change. Changes take effect immediately and survive a later error in the same callback. Omitted fields keep their values. Each edit to a tracked objective or score sends at most one update. `reset` removes one score and returns false if absent. Only the value is compared with `expected`. A mismatch or writing a read-only value gives `conflict`. A read-only score can be removed, as `/scoreboard players reset` does. A new score has no label unless you give it one. On an objective with `auto_update`, a command, trigger or criterion that changes the score sets the label to the holder's display name. You can still edit an existing score’s label and number format. New scores start locked. Display edits leave the `/trigger` lock alone.

The raw calls use unnamed NBT compounds. A missing score returns zero bytes. `serial`, `value` and `expected` are `Int` fields. `criterion` is a string. `slots` lists slot names in ID order. `hearts`, `auto_update`, `read_only` and `locked` are `Byte` flags, 0 or 1. `title` and `label` are saved text components. The `type` in `format` is `minecraft:blank`, `minecraft:fixed` with a component in `value`, or `minecraft:styled` with style fields. Later versions can add fields, slots and formats. The SDK gives you a format it doesn't know in `other_format`.

Set `clear_label` or `clear_format` to `Byte` 1 and omit the corresponding field. Empty edits, unknown or repeated keys, contradictory fields and wrong types give `bad_argument`. Objective and holder names must be nonempty and fit both 32,767 UTF-16 units and 65,535 modified UTF-8 bytes each. An NBT reply or edit over 256 KiB or nested more than 64 levels deep gives `budget_exceeded`.

API 1.171 can list the scoreboard, change what its display slots show and remove an objective. This shows the points in the player list alone, empties the sidebar and removes the last round's objectives:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{DisplaySlot, LiveObjective, clear_slot}

pub fn end_round(ctx: LiveCtx) ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    _ = try points.show_only(ctx, some(DisplaySlot.PlayerList))
    _ = try clear_slot(ctx, DisplaySlot.Sidebar)
    for o in try LiveObjective.all(ctx, some(String("dummy"))) {
        if o.key.name.starts_with("round.") { try o.key.remove(ctx) }
    }
}
```

`LiveObjective.names` and `LiveObjective.all` cover every objective, or only those with one criterion, such as the one `Statistic.criterion()` gives. `shown_in` finds the objective in a slot. `show` puts an objective in a slot in place of what was there, and `show_only` also takes it out of the others. `DisplaySlot.TeamSidebar(color)` is the sidebar for players on a team of that color. These calls return false if nothing changed. `remove` takes the objective's scores with it. The game allows an objective with an empty name, but no other call can read it, so only `names` includes it.

`score_entries` lists every entry, `scores_of` reads all scores of one and `reset_scores` drops the entry with all of them. An entry whose last objective was removed stays listed until it's reset. The raw calls are `live_scoreboard_names` and `live_team_page`, with up to 4,096 names a page, `live_display_slot`, `live_objective_remove` and `live_entry_reset`.

### Marks on maps

`live_map_mark` puts a mark on a map, by the map's ID, the `minecraft:map_id` of its stack, and a key of the plugin's. The same key again changes that mark. It looks like a `minecraft:map_decoration_type`, vanilla's or one the plugin [registered](registries.md#what-can-be-registered). It's shown within 63 pixels of the map's middle, and the function says whether it is. The bytes in `data` are the plugin's own, such as where the block is that the mark stands for. A client with the plugin's mod is sent a mark of a type the plugin registered only once the plugin has called `registry_remap` for `REGISTRY_MAP_DECORATION_TYPE`.

Marks are saved with the map. While the plugin isn't loaded they're kept and not shown. Another plugin's marks can have the same keys, and neither plugin sees or changes the other's. A locked copy of the map has the marks too.

Vanilla takes a banner off a map as the map is drawn anew there and the banner is gone. `map_mark_check` is the same for a mark: it comes with the map's ID, the key and `data` when the column of blocks the mark was put at has been drawn. Look at the block in the world, and call `live_map_unmark` or `live_map_mark` if it isn't as it was. The input:

| Bytes | |
| --- | --- |
| 0 to 7 | The world's handle, a `u64` |
| 8 to 11 | The map's ID, an `i32` |
| 12 to 15 | How many bytes the key has, a `u32` |
| From 16 | The key, then `data` |

To have a click with a map put a mark on or take it off, as with a banner, answer `use_block` for `minecraft:filled_map`: `live_map_unmark` where `live_map_mark_data` gives the same as the mark would have, or else `live_map_mark`, unless `live_map` says more than 256 are `counted`.

## Data packs

A plugin's `data/` folder is a [data pack](registries.md#in-a-data-pack) with its recipes, tags, loot tables and advancements. `pack.mcmeta` beside it with `below_world` lets a world's own packs change them.

| Function | Gives |
| --- | --- |
| `live_resources` | The files in a folder of every pack, such as `recipe` or `recipe/crafting`: the ID of each, such as `create:recipe/crafting/shaft.json`. |
| `live_resource` | One file, from the highest pack that has it. |
| `live_tag` | What's in a tag, as runtime IDs. |
| `live_data_fix` | Brings a structure, a text, a block state or a stack from an older version of the game up to this one's. |

Read what you need at `start` and again at `reload`, not in every tick. Both can read files of the plugin's own that vanilla has no use for, such as recipes of its own machines. A name nothing has gives `not_found`, and it's easy to log that and never look, so have a test look up every tag, sound and advancement the code names.

In `calcite.pack_entries`, `pack_files(ctx, "recipe")` lists each selected file once in file ID order, including subfolders. Give a full ID such as `probe:recipe/turning/cog.json` to `ctx.live_resource` to read the winning file.

`pack_keys(ctx, "recipe")` lists valid JSON entry keys in that same order without reading their contents. The example gives `probe:turning/cog`. With `pack_keys(ctx, "recipe/turning")` it gives `probe:cog`. Pass that key to `pack_value(ctx, "recipe/turning", "probe:cog")`. Only the final `.json` is removed. An empty folder gives an empty list.

### Animal variants

Use `calcite.variants` for cats, chickens, cows, frogs, pigs, wolves and zombie nautiluses. Frogs and zombie nautiluses have skins only. Wolves use `Assets.Wolf` with wild, tame and angry textures. Save the two JSON values below at `Animal.Pig.skin_path("farm:reed")` and `Animal.Pig.sound_path("farm:reed")` respectively. Supply the texture in the resource pack.

```calx
import calcite.{AbiError}
import calcite.sounds.{SoundEvent}
import calcite.variants.{Animal, Assets, Cue, Model, SkinVariant, SoundVariant}
import std.json.{Json}

pub fn pig_files() -> (Json, Json) ! AbiError {
    let skin = SkinVariant {
        animal: Animal.Pig,
        assets: Assets.Skin("farm:entity/reed"),
        model: Model.Cold,
    }
    let voice = SoundVariant {
        animal: Animal.Pig,
        adult: [(Cue.Ambient, SoundEvent.Named("minecraft:entity.pig.ambient"))],
    }
    return (try skin.json(), try voice.json())
}
```

Add `SpawnRule` entries to `spawn_conditions` for natural spawning. A rule without a condition matches everywhere. Builders repeat adult values when a required baby set is omitted. An explicit empty baby sound set stays empty. Cows share one sound set. Use `SkinVariant.read` and `SoundVariant.read` for JSON, or their `live` methods for the highest-priority selected pack containing the file. Readers require both sets where the format does.

## The ordinary API

In a live call, functions of the region and global scope that don't go by a region work too: `log`, `id_resolve`, `player_send`, `data_read` and `data_write`, `task_schedule`, `message_send`, `async_file`, `custom_payload_send` and so on. They work for any player, wherever they are, and need the same capabilities as elsewhere. What they change happens once the call has ended, and not at all if it fails.

These ordinary calls are unavailable in a live callback.

| Instead of | Which gives | Use |
| --- | --- | --- |
| `block_get`, `block_set`, `blocks_read`, `blocks_write` | `out_of_region` | `live_block_get`, `live_block_set`, `live_blocks_read` |
| `block_conditions` | `out_of_region` | Call it in region or server scope. |
| `entity_spawn` and other calls on a region's entities | `wrong_phase` or `unsupported` | `live_entity_spawn` and the others |
| `entity_by_uuid` | `wrong_scope` | `live_entity_by_uuid` |
| `player_teleport_request` | `wrong_phase` | `live_entity_place` |

A command that `command_run_console` runs comes after the call as well, so its effect can't be read in the same call.

What's registered at load, such as `registry_register`, `command_register` and `event_subscribe`, has no method on `LiveCtx`.

A plugin can have [`whole_world`](calling-the-host.md#the-whole-world) as well. Its events, commands and tasks then reach the whole world through the ordinary functions, with the instance's memory. Its live calls stay as they are, and `chunk_load` and `player_has_played` give `wrong_scope` in them. When another plugin's `chunk_load` makes chunks load or unload, the instance is told once that plugin's call has ended.

## Later

- **For a block**: `live_tick_schedule`, which calls its `tick` callback.
- **For anything in the instance**: a number of ticks in the struct, counted down in `level_tick` or `tick_end`. That's the usual way.
- **With `task_schedule`**: the task's call has the instance's memory but not the live scope, so it can only leave a note. The same goes for events, messages and the results of `async_file` and `async_http`.

```calx
struct Notes {
    /// Results that came in and wait for the end of the tick.
    arrived: List<List<u8>> = List<List<u8>>()
}

impl Notes {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) ! AbiError {
        if kind == CALL_KIND_ASYNC {
            // No `live_*` function works here.
            self.arrived.push(try c.async_result(AsyncOp { raw: u64_le(input, 0) }))
        } else if kind == CALL_KIND_LIVE and u32.wrap(target) == LIVE_CALL_TICK_END {
            for one in self.arrived.copy() { try use_result(c, one) }
            self.arrived.clear()
        }
    }
}
```

`part_call` has to pass `CALL_KIND_ASYNC` on for this, and a plugin that also uses `@io` or `kit.file` then needs to tell its own operations from those.

## Limits

| Limit | |
| --- | --- |
| Time | 5 seconds for each call, or a fifth of `crash-hang-seconds` or `max-tick-time` where that's less, apart from the plugin's tick budget. `start` has twice that. A `tick-budget-ms` above that in `plugins/capabilities.toml` counts instead. That only stops a call that hangs. A tick has 50 ms for everything, so aim for a few. This goes for all calls that have the instance's memory, events and tasks too, but not for its services and its handlers of other plugins' events, which have the [tick budget](capabilities-and-budgets.md#budgets) for each call. `hold_tick` changes nothing about it, and live calls don't count against plugins that have it. |
| Memory | `plugin-heap-mb`, 256 MiB by default, or the plugin's own `heap-mb` in `plugins/capabilities.toml`, up to 1024. It holds everything the instance keeps, for as long as it runs. |
| Log | 128 lines or 64 KiB in one call. |
| `live_blocks_read` | 4,096 blocks. |
| `live_clip`, `live_clip_hits` | 4,096 blocks along each axis. |
| `live_collide`, `live_entity_move`, `live_entity_box` | 33,554,432 blocks that the box and its way go over, and a way of 1,000 along each axis. |
| `live_tick_schedule` | 72,000 ticks. |
| Positions | 30,000,000 blocks from the middle along x and z, and 20,000,000 along y. |
| NBT | 496 levels deep. |

What goes over one of the last six gives `bad_argument`.

Build with `calx build --plugin --release`. The Create plugin runs about five times as fast that way as in a debug build.

## Threads

Everything the instance gets runs on the server thread, one call at a time, and the rest of the server waits. It needs no locks. Off that thread are:

- worldgen stages, which run on workers without the instance's memory,
- raw packet frames, which have their own,
- file, HTTP, SQL and socket work, whose results come back as calls.

A live call of another plugin can't come in between either. Two plugins with live instances take turns, in load order.

## Pitfalls

Most of these came up while the Create mod was made into a plugin.

- **A callback that never comes.** Its name isn't in the definition's `callbacks`. Nothing says so.
- **Redstone or boxes gone after a restart.** `live_signal_set` and `live_block_boxes` last until the block or its chunk goes. Set them again at `chunk_load`.
- **Everything twice after a fault.** `start` didn't clear what was there. See [faults](#faults).
- **A list that changes under a loop.** Setting a block can bring callbacks that add and remove block entities. Loop over a copy, and check that each is still there.
- **Acting on the first `live_event` before taking the second.** What you do then sets off more, and the order is lost. Take all, then act.
- **A machine cut in half by an unloaded chunk.** Its other end reads as `not_found`. Leave it as it is, and put it right at that chunk's `chunk_load`.
- **Data sent too often.** A client gets a block entity's data with the chunk, and `chunk_watch` comes right before that. Write what goes on by itself, such as an angle, there, and use `send` only for changes a client can't work out.
- **What clients can make the plugin remember.** A payload can name any position, player or number. Limit how much is kept for each player, and drop it at `player_leave`.
- **An old handle.** An entity in another world has another handle. Keep UUIDs for what has to last, and look them up with `live_entity_by_uuid`.
- **An answer to `craft` that depends on more than the grid.** The server keeps each answer.
- **Recipes with a `craft` handler.** Both calls use answers the server has kept. `live_craft` skips unanswered recipes. `live_craft_preview` stops at the first with `pending`. Normal crafting supplies the answer, so it can stay `pending` until someone tries that grid. A live call cannot start another. For the same reason `entity_save` doesn't come during a call: `live_entity_read` gives what was kept last.
- **A debug build in use.** See [limits](#limits).

## Testing

A live instance needs a server with worlds, so [a test of the host alone](testing.md#test-the-host-alone) isn't enough. Start a test server on a world folder of its own, never on one you care about, and check through commands: `/setblock`, `/data get block`, `/execute if block`, `/tick step` and `/forceload`. What `data get block` shows is what's saved, so it also tests `block_entity_read`.

Tests worth having for each block entity:

1. Place it, use it, and compare `/data get block` with what you expect.
2. Unload its chunk and load it again. `/forceload remove` unloads a chunk only if no forced chunk is within three and nobody is near.
3. Stop the server, start it, and look again.
4. `/setblock` with NBT, `/setblock` with `strict`, and `/clone`.
5. A panic on purpose, and that everything goes on after it.

In Calcite's checkout, `src/test/plugin_live*.calx` test the live functions with a small plugin and a server in one process, and `src/test/support/live_probe.calx` sets that up. `src/test/plugin_live_showcase.calx` runs the sample.

Reference: [live](api/live.md), [layouts and constants](api/types.md).
