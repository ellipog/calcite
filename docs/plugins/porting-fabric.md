---
title: Porting a Fabric mod
description: Where Fabric API's events, registries, networking and storage have a counterpart in Calcite's plugin API, and what has none.
---

# Porting a Fabric mod

Calcite doesn't load Fabric mods. It isn't written in Java, so there's no class for a mod to call or a mixin to change. To port a mod, you write its server side again as a Calx plugin. Its data pack files mostly carry over, and players can keep the Fabric client mod if the plugin speaks its protocol.

This page is for people who know Fabric API and want to find the same thing here. The Fabric names are those of Fabric API for Minecraft 26.4.1. Build [your first plugin](first-plugin.md) before you start. Check the mod's license too: a port is based on the mod's code.

The [Fabric scanner](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) lists the Fabric API calls a mod uses and their Calcite counterparts.

## Pick the kind of plugin

| The mod | Port it as |
| --- | --- |
| Reacts to events, adds commands, or adds items and simple blocks | An ordinary plugin. Vanilla clients can join, and it can also be built as [WebAssembly](wasm.md). |
| Has machines, networks, vehicles or menus with slots of its own | A plugin with a [live instance](live-instance.md), which keeps its memory and changes the world at once. It's native only and needs the `live` capability. |
| Needs its client mod | Either kind, with the `modded_clients` capability. See [networking](#networking). |

An ordinary plugin keeps nothing in memory between calls, so a static field or a map in the Java code becomes a [saved or session record](data-and-config.md). What a handler changes applies when it returns, and a handler that fails changes nothing.

## A small port

This Fabric code counts the blocks each player breaks:

```java
static final AttachmentType<Integer> MINED = AttachmentRegistry.createPersistent(
    Identifier.fromNamespaceAndPath("miner", "mined"), Codec.INT);

public void onInitialize() {
    PlayerBlockBreakEvents.AFTER.register((level, player, pos, state, blockEntity) ->
        player.setAttached(MINED, player.getAttachedOrElse(MINED, 0) + 1));
}
```

In Calcite, the attachment is a `@save` record and the callback is an `@on` handler:

```calx
import calcite.{AbiError, EVENT_FLAG_CANCELLED, RegionCtx}
import calcite.attrs.{Owner, Priority, on, plugin, save}
import calcite.kit.{Event}

@plugin(id: "miner", name: "Miner", version: "0.1.0")
pub struct Miner {
    mined: Mined
    count: Count
}

@save(per: Owner.Player)
pub struct Mined {
    pub blocks: i32 = 0
}

@on("block_break", priority: Priority.Observe)
pub fn count(ctx: RegionCtx, e: Event) ! AbiError {
    if (try ctx.event_flags()) & EVENT_FLAG_CANCELLED != 0 { return }
    let player = e.player("player") else return
    var mined = try Mined.of(ctx, player)
    mined.blocks += 1
    try mined.put(ctx, player)
}
```

`plugin.toml` asks for the `events` and `persistence` capabilities. An `Observe` handler runs after all others, so it sees whether one of them cancelled the break. The block is usually still there at that point.

The saved record outlives the player's death. Fabric resets an attachment then, unless it's built with `copyOnDeath()`.

## Events

A Fabric callback that returns `false` or `InteractionResult.FAIL` becomes a handler that calls `Event.cancel`. Unlike a Fabric callback, a cancelled [event](events.md) still reaches the later handlers.

| Fabric API | Calcite |
| --- | --- |
| `ServerLifecycleEvents.SERVER_STARTED`, `SERVER_STOPPING` | `"server_started"`, `"server_stopping"` |
| `ServerLifecycleEvents.END_DATA_PACK_RELOAD` | `"datapack_reload"`, only when the reload worked |
| `ServerTickEvents.START_SERVER_TICK`, `END_SERVER_TICK` | `"tick_start"`, `"tick_end"`. For work every few ticks, use [`@every`](tasks-and-messages.md#tasks). |
| `ServerPlayConnectionEvents.JOIN`, `DISCONNECT` | `"player_join"`, `"player_quit"` |
| `ServerPlayerEvents.AFTER_RESPAWN` | `"player_respawn"`, which comes just before the client is told and can still change the place |
| `ServerMessageEvents.ALLOW_CHAT_MESSAGE` | `"player_chat"` |
| `UseBlockCallback`, `UseItemCallback`, `UseEntityCallback` | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `AttackBlockCallback`, `AttackEntityCallback` | `"player_attack_block"`, `"player_attack_entity"` |
| `PlayerBlockBreakEvents.BEFORE` | To stop a break, cancel `"player_break_check"`. This requires `protect_mining`. Use `"block_break"` to change drops and XP. |
| `PlayerBlockBreakEvents.AFTER` | `"block_break"`, with an `Observe` handler for `AFTER`. If the block has to be gone, use `"block_break_committed"`, which needs `action_audit`. |
| `ServerLivingEntityEvents.ALLOW_DAMAGE` | `"entity_damage"`, which can also change the amount |
| `ServerLivingEntityEvents.AFTER_DEATH` | `"entity_death"` for mobs, `"player_death"` for players |
| `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` | `"player_change_world"` |
| `ServerMobEffectEvents.ALLOW_ADD` | `"effect_apply"`, only for effects from consumed items, splash potions, effect clouds and tipped arrows |
| `ServerChunkEvents.CHUNK_LOAD`, `CHUNK_UNLOAD` | `"chunk_load"`, whose `generated` field covers `CHUNK_GENERATE`, and `"chunk_unload"` |
| `ServerEntityEvents.EQUIPMENT_CHANGE` | `"player_equipment_changed"`, for players only |

`ServerEntityEvents.ENTITY_LOAD` has no exact counterpart. `"entity_spawn"` fires for new entities, but not for those that load with their chunk.

## Content and data

| Fabric | Calcite |
| --- | --- |
| `Registry.register` for blocks, items, entity types and fluids | [`@block`, `@item`, `@entity` and `@fluid`](registries.md#example), or `registry_register` for the other keys and registries |
| Overriding methods of `Block`, `Item` or `Entity` | A `template` or `base` for vanilla behavior, and [callbacks](registries.md#callbacks) for your own |
| `FlammableBlockRegistry` | The `ignite` and `burn` keys apply only to blocks your plugin defines |
| Recipes, tags, advancements and loot tables in `data/` | The same files in the [plugin's `data/`](registries.md#in-a-data-pack) |
| Recipes added in code | [`recipe_register`](registries.md#recipes) |
| Changing vanilla recipes | [`data/`, `pack.mcmeta`](registries.md#changing-vanilla-recipes) |
| `LootTableEvents.MODIFY` | Append pools when tables load with [`loot_table_add`](registries.md#loot-tables) |
| `LootTableEvents.MODIFY_DROPS` | `drops` in `"block_break"` and `"entity_death"`, or a [`"loot"` provider](providers.md#loot) for the tables it covers |
| `BiomeModifications.addSpawn` for a mob of your own | [`spawns`](entities.md#spawning-by-itself) in its definition |
| `CommandRegistrationCallback` | [`@command`](commands-and-permissions.md) |
| `AttachmentRegistry`, `SavedData` | [`@save` and `@session`](data-and-config.md) for a player, an entity, a chunk, a world or the plugin |
| Data on a block entity of your own | [`BlockIdentity`](data-and-config.md#data-on-a-custom-block-entity), or `live_block_entity_write` in a live instance |
| A config file or library | [`@config`](data-and-config.md#config), kept in `plugins/<id>/config.toml` |
| Transfer API's `Storage<T>` | In a live instance, [`calcite.transfer`](live-instance.md#containers-and-stacks) to reach another plugin's storage, and answers to `storage_read` and `storage_move` to offer your own. [Units and the other loaders' names](porting-neoforge.md#items-fluids-and-energy) |
| An API for other mods | [Services](services.md) |

By default a plugin's `data/` loads after the world's packs and wins over them. A Fabric mod's files load below them. To keep it that way, set [`below_world`](registries.md#in-a-data-pack) in the plugin's `pack.mcmeta`.

A vanilla client sees a custom block as its `shown` state or its template, and a custom item as its `base`. An item without a `base` needs a client with the mod. See [clients](registries.md#clients).

## Networking

A client mod keeps working if the plugin uses the same channels and writes the same bytes. Calcite doesn't know the mod's `StreamCodec`s, so the plugin reads and writes each payload itself.

| Fabric API | Calcite |
| --- | --- |
| Reading and writing fields (`FriendlyByteBuf`) | [`PayloadReader`, `PayloadWriter`](raw-packets.md#reading-and-writing-fields) |
| `PayloadTypeRegistry`, `ServerPlayNetworking.registerGlobalReceiver` | [`channel_register`](raw-packets.md#custom-payload-channels), then a message call for each payload |
| `ServerPlayNetworking.send` | `custom_payload_send` |
| `ServerConfigurationNetworking` | [`config_task_register`](raw-packets.md#configuration-tasks) |
| Registry sync | Not sent for you. The client's numbers go in [`registry_remap`](raw-packets.md#registry-remapping). |
| `DynamicRegistries.registerSynced` | [`pack_registry_send`](raw-packets.md#data-pack-registries) |

A payload arrives on the network side, where the plugin can't touch the world. Pass it on to the player's region with [`message_send`](tasks-and-messages.md#messages). While a configuration task of the plugin's runs, its payloads go to the task instead. In play, a [live instance](live-instance.md#clients-with-the-mod) gets payloads in its own namespace directly.

## Mixins

There are no mixins. Look at what the mixin is for, then try these in order:

1. An [event](events.md) that can cancel or change it.
2. A [provider](providers.md), which wraps or replaces a whole system: combat, mob AI, block rules, fluids, spawning, trades or world generation.
3. A [live instance](live-instance.md), which is asked about clicks before the server acts on them.

If none of them reaches it, [open an issue](https://github.com/ellipog/calcite/issues) that says what the mod changes and when. Events and functions can be added without breaking other plugins.

## Without a counterpart

- Calcite can't add features to existing biomes from code, as `BiomeModifications.addFeature` does. Ship the whole biome file in `data/` instead.
- A plugin can't use a Java library, and other Fabric mods can't call it.
