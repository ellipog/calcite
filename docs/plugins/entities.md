---
title: Entities
description: Reading entities' position, motion and state, and spawning, moving, damaging and changing them.
---

# Entities

A plugin names an entity with an `Entity` handle and reads it as an `EntitySnapshot`. Entity calls run in a region and work on entities in that region. A [live instance](live-instance.md#entities) has calls of its own, for any entity on the server.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

Normal region events, player-following tasks and region commands can query local entities and queue changes with `world_write`. Reads show the current callback's snapshot, not its queued writes. Successful writes apply in order at step end; a fault discards the call's writes. [Mob AI](providers.md#mob-ai) and [combat](providers.md#combat) retain their provider-specific rules.

## Snapshots

`entity_snapshot(entity)` returns an `EntitySnapshot`:

| Field | Holds |
| --- | --- |
| `entity` | The entity's handle. |
| `kind` | The entity type's registry entry, for `id_name`. |
| `uuid_most`, `uuid_least` | The UUID. |
| `x`, `y`, `z` | The position. |
| `vx`, `vy`, `vz` | The motion, in blocks per tick. |
| `yaw`, `pitch` | Which way it faces. |
| `health` | Health, or 0 for an entity that isn't living. |
| `flags` | 1 on ground, 2 sneaking, 4 sprinting, 8 on fire, 16 invisible, 32 glowing, 64 living, 128 a player. |

It fails with `stale_handle` for an entity it can't find, and `out_of_region` for one in another region.

## Chunk access and entity queries

In API 1.154, `ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` checks every chunk between the two corners, including both ends. Reversed bounds, more than 1024 chunks or a chunk outside the `i32` block range give `bad_argument`. A stale world gives `stale_handle`.

In a region, the result is true when the region owns every chunk. Chunks lent to this callback count too. For a valid area, server scope with `whole_world` returns true. Global and live scopes return false. The result doesn't identify the owner or guarantee that chunks are loaded, that you can write or that a later call will have access.

In `calcite.regions`, `owns_chunk`, `owns_block` and `owns_location` check a square with a radius of 0 to 15 chunks. The default is 0. `owns_entity` converts `out_of_region` to false and propagates other errors.

`ctx.entities_in_box_filtered(world, box, filter)` uses a `BlockBox` and a `Filter` registered by this plugin during its current load. It keeps the position test, snapshot and order of `entities_in_box` without extending access.

The SDK helpers `entities` and `nearest` take an optional filter. They test exact positions inside an `Aabb`, including lower bounds and excluding upper bounds. `nearest` takes a `Vec3` point and keeps the first match on a tie. Use a positive span on each axis and a finite point.

`count_in_block` returns `none` outside the region and `some(0)` for an accessible block with no matches.

```calx
import calcite.{AbiError, BlockPos, Filter, RegionCtx, World}
import calcite.geometry.{block_bounds}
import calcite.regions.{entities, owns_block}

pub fn count_in_block(ctx: RegionCtx, world: World, at: BlockPos, wanted: Filter) -> usize? ! AbiError {
    if not (try owns_block(ctx, world, at)) { return none }
    let matches = try entities(ctx, world, block_bounds(at), filter: some(wanted))
    return some(matches.len())
}
```

## Attack weapons

Use `AttackWeapon.read(ctx, entity)` in a region or with `whole_world`. For a player, pass the result of `ctx.player_entity(player)`. A live instance uses `AttackWeapon.live(ctx, entity)` (`live_entity_weapon`). The read sees the current stack. Queued changes take effect after they commit.

The `source` is a `WeaponSource`. For players the stabbing hand takes priority, followed by the active spin and then the main hand. A spin can be empty even with a full hand. Mobs and armor stands use the main hand. The optional `item` is a detached `ItemEdit`. Editing it leaves the entity alone.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.weapons.{AttackWeapon, SavedLauncher}

pub fn saved_crossbow(ctx: RegionCtx, arrow: Entity) -> ItemEdit? ! AbiError {
    let hit = try AttackWeapon.read(ctx, arrow)
    if let SavedLauncher.Crossbow = hit.saved_launcher() { return hit.item.copy() }
    return none
}
```

An arrow or spectral arrow keeps its launcher separately from the pickup item. `saved_launcher()` recognizes a bow or crossbow by the saved ID and preserves any other ID as `SavedLauncher.Other(id)`. A command can supply that stack, and hits can wear it out. The ID alone cannot tell you how the arrow was fired. Tridents, snowballs and ice balls use their own stack. The SDK preserves an unknown source as `WeaponSource.Other(name)`. Firework rockets have no weapon slot.

## Active item use

`ActiveUse.read(ctx, entity)` reads what a player, living mob or armor stand was using at the last update. `ActiveUse.player(ctx, player)` looks up the entity with `player_entity`. Both use `entity_active_item` in a `RegionCtx` or `ServerCtx`. The host must lend the local entity to the callback. No extra grant is needed. In a `LiveCtx`, `ActiveUse.live(ctx, entity)` uses `live_entity_active_item` with the `live` grant.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

The read changes nothing and ignores pending slot edits. An empty unnamed NBT compound gives `none` when idle or without a usable stack. Otherwise `hand` is an Int (`HAND_MAIN` = 0 or `HAND_OFF` = 1) and `item` is a Compound read as a detached `ItemEdit`. Use `item_id()` and `amount()` on the stack.

`duration`, `remaining` and the optional `block_delay` are signed Int ticks. Only `remaining` may be negative. `elapsed()` subtracts `remaining` from `duration` in `i64`. Only players can have a delay. It accounts for defaults, overrides and removals. `blocking()` is true when a delay is present and the elapsed time has reached it. It cannot predict a hit or damage. A player's `duration` is the one the use started with. A mob's is worked out from the stack it uses now.

The read fails for a stale handle, a nonliving entity, a missing binding, the wrong region or a reply over 1 MiB. In `entity_land` and `mob_item_damage` the event's own mob can't be read and gives `wrong_phase`.

## Actor controls

In a `LiveCtx`, `ActorControls.read(ctx, entity)` from `calcite.actor_controls` calls `live_actor_controls` with the `live` grant. It always reports `horizontal_collision` and `vertical_collision`. If terrain or block data is missing, `climbing` is `none`. The read never requests chunks.

For a player, `source` is `ControlSource.Player` with the last reported `PlayerKeys`. The `input_flags` bits are `forward()` (1), `backward()` (2), `left()` (4), `right()` (8), `jump()` (16), `sneak()` (32) and `sprint()` (64). Left is positive on `sideways_axis()` and forward on `forward_axis()`. Opposite keys cancel. The read infers neither yaw nor upward input for players.

For mobs and armor stands, `ControlSource.Mob` carries `MobControls` with `body_yaw`, `sideways`, `upward`, `forward` and `jumping`. These inputs give no displacement or prediction. The read fails for a stale handle, a remote or nonliving entity, or a reply over 1024 bytes.

## Dropped items

Use `calcite.dropped_items` with a `minecraft:item` in a region or with `whole_world`. The optional UUIDs have different roles. `owner` limits pickup to one player. `thrower` records who threw the item. `ready_for` checks the owner and delay only. Stack bindings, protection, events and inventory space still matter. Hoppers ignore both the owner and the delay, and mobs ignore the owner.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.dropped_items.{DropEdit, DropState}

pub fn reserve(ctx: RegionCtx, item: Entity, player: Uuid) ! AbiError {
    let state = try DropState.read(ctx, item)
    if state.owner != none or state.pickup_delay != 0 { return }
    let edit = DropEdit { owner: some(player), pickup_delay: some(20) }
    try edit.apply(ctx, item)
}
```

`DropEdit.apply` queues one `world_write` merge. Omitted fields stay as they are. `clear_owner` and `clear_thrower` remove a UUID. An item spawned in the same call can't be edited yet, so put its fields in the spawn's NBT. A read takes the full entity NBT and a change reloads the stack, so avoid doing either every tick.

`health` sets the dropped item's remaining health from 1 to 32767. It leaves the stack's durability alone.

`age` accepts -32768 to 32767. At 6000 ticks the item despawns. `FROZEN_AGE` stops aging. `pickup_delay` accepts 0 to 32767 ticks. Some mobs also check this delay. `NEVER_PICKUP` keeps the delay from counting down. Either special value prevents merging. Set the corresponding field to 0 to restart the lifetime or end the delay. A live instance can change the timers immediately with `live_set_age` and `live_set_pickup_delay`.

Use `DropEdit.spawn` for an exact `Vec3` or `DropEdit.scatter` for a random spot in a `BlockPos`. Scatter draws three values with `random_float` from the plugin's stream, picks the middle half of each axis and lowers Y by 0.125 blocks, half the item's height.

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx, Uuid, World}
import calcite.dropped_items.{DropEdit}
import calcite.items.{new_item}

pub fn drop_reward(ctx: RegionCtx, world: World, pos: BlockPos, player: Uuid) -> Entity ! AbiError {
    let item = try new_item("minecraft:emerald")
    let edit = DropEdit { owner: some(player) }
    return try edit.scatter(ctx, world, pos, item)
}
```

Set `owner` or `thrower` as needed. `clear_owner` and `clear_thrower` are invalid at spawn. The default pickup delay is 10 ticks.

Both calls need `world_write`. Before reserving an ID, `world_drop_item` checks that the supplied stack can be saved and that neither it nor its contents are bound. The usual `entity_spawn` protections and cancellation still apply, so the returned handle is provisional. Neither call debits a player's inventory, issues a receipt or fires `item_drop` or `player_drop_result`.

## Area effect clouds

Use `CloudState.read` on an existing `minecraft:area_effect_cloud` in a region or with `whole_world`. It reads the full entity NBT. The owner UUID is read-only here. The saved doses precede duration scaling and `custom_color` is only an explicit override.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEffect}
import calcite.potions.{CloudEdit, CloudState}

pub fn slow_cloud(ctx: RegionCtx, cloud: Entity) ! AbiError {
    let state = try CloudState.read(ctx, cloud)
    var mix = state.contents.copy()
    let dose = ItemEffect { id: "slowness", ticks: 80 }
    if not (try mix.put_custom(dose)) { return }
    let edit = CloudEdit { radius: some(2.0f32), custom_effects: some(mix.custom_effects.copy()) }
    try edit.apply(ctx, cloud)
}
```

`duration` counts ticks after the wait. `-1` disables expiry by time. Changing it preserves age. The radius must be finite and between 0 and 32. Wait and reapplication times cannot be negative. Use built-in potions and effects only. A shrinking cloud with a radius below `0.5` disappears on its next active tick.

`put_custom` skips an existing type by default. `replace: true` replaces the first match. `remove_custom` removes all matches. `CloudEdit.apply` queues one `world_write` merge. Omitted fields stay unchanged. `custom_effects` replaces the whole list, so combine changes before applying. An empty list clears it. Read again in a later callback to check what took effect.

In `CloudEdit`, `none` keeps the current `base` or `custom_color`. Neither can be cleared this way. If two plugins read the same effects list and each add an effect, both calls can succeed and the second list replaces the first.

## Villager gossip

Read a villager or zombie villager in a region or with `whole_world`. A live instance can use `VillagerGossip.live(ctx, entity)`. Both read the full entity compound once. Keep the snapshot to look up several UUIDs.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` accepts a saved compound you already have. A missing `Gossips` field gives `none`. An empty list gives an empty `by_target` map. Malformed records give `bad_layout`. A gossip type your SDK doesn't know is skipped. The read helpers reject more than 1 MiB with `budget_exceeded`.

Each `Reputation` holds the raw points. `weighted()` counts `major_negative` at −5, `minor_negative` at −1, `minor_positive` at 1, `major_positive` at 5 and `trading` at 1. It returns an `i64` score. Trade prices also depend on the offer and other effects.

## Mob conversions

Use `calcite.conversions` from a native plugin with `live`. The target must be a living, local vanilla mob in a fully loaded chunk. `live_conversion_state` reads one track without advancing it or drawing a random number. `live_conversion_edit` applies the edit immediately and returns `true` only if something changed. Protection can block an edit. A busy target gives `conflict`. When the server ticks entities on several threads, every target is busy during `LIVE_CALL_ENTITY_TICK`, so use `LIVE_CALL_TICK_END` there.

This caps a running cure at 100 ticks and keeps the player’s UUID.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.conversions.{Conversion, ConversionTrack}

pub fn adjust_conversion(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let cure = try Conversion.read(ctx, entity, ConversionTrack.Cure)
    let left = cure.remaining else return false
    if left <= 100 { return false }
    return try Conversion.retime_cure(ctx, entity, 100)
}
```

`remaining` is `none` when idle and for zombification. SDK tick counts must be nonnegative. Zero on a countdown means the conversion is due on the next eligible tick. The normal spawn checks still apply.

`water` checks for submerged eyes on `zombie`, `husk` and `frostbite`. `powder_snow` checks for `skeleton`, `zombie`, `husk` and `drowned` in powder snow without gear that prevents freezing. Pass `none` to stop and clear exposure. Disabling AI pauses both tracks. When exposure ends, the next AI tick clears that track. That includes a track you start on a mob that isn’t exposed.

`cure` starts or retimes a `zombie_villager` cure, which runs even with AI disabled. Only a new cure removes Weakness and applies Strength. Use `quiet` to suppress the start sound. Strength has its own duration. Reloading a mob in the middle of a cure applies the usual start effects again and can extend Strength.

`credit` changes the player on a running cure. For both `cure` and `credit`, `none` clears the player. An all-zero UUID still counts. `retime_cure` keeps the player or starts without one. `stop_cure` ends the cure and clears the player.

For `piglin`, `piglin_brute` and `hoglin`, `zombification` sets elapsed ticks (0 to 300), immunity or both. `running` reflects the biome at the mob’s feet, its AI and its immunity. At 300 the next eligible tick triggers conversion. A safe biome or immunity resets the count on the next AI tick.

## Mob timers

`calcite.mob_timers` uses the same `live` access and protection rules as conversions. Edits apply immediately, change all selected fields together and return `true` only on a change. This example puts out a manually lit fuse and resets its progress.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_timers.{CreeperFuse, FuseEdit}

pub fn adjust_fuse(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let fuse = try CreeperFuse.read(ctx, entity)
    if not fuse.ignited { return false }
    let edit = FuseEdit { elapsed: some(0), ignited: some(false) }
    return try edit.apply(ctx, entity)
}
```

Clearing `ignited` alone starts defusing. AI can prime the creeper again. Its fuse advances even with AI off. Only a normal tick can set off the blast. Keep `elapsed` within the new `duration` (1 to 32767 ticks). Neither progress nor direction is saved. Clients aren’t sent progress or duration, so the swelling they show can differ from an edited fuse. A charged creeper doubles the base radius (0 to 64).

Pass `none` to `MobTimer.limit_vex` to remove the limit. `age_endermite` sets ticks lived. Only persistence pauses the count. At 2400 the next tick removes the endermite even if it is persistent or its AI is off. For `cooldown_allay`, -1 holds duplication and 0 allows it. `reset_allay` sets 6000 ticks.

Use `BeeTimers.read` and `BeeEdit` for bees. Setting `nectar` to `true` resets `without_nectar`. A positive count with nectar is invalid. Setting `anger_ticks` to zero ends the anger, and a bee with AI drops its target on its next tick. AI can renew the anger. `since_sting` isn’t saved. With AI off, the sting and nectar counters pause while the hive delay keeps counting down. For positive anger ticks, the resulting game time must also be positive and fit in an `i64`.

| SDK type | Read | Edit |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## Mob states

Since API 1.175, `calcite.mob_states` reads and changes what mobs are doing. Access and protection work as for [mob timers](#mob-timers). A change acts at once, as if the mob's own AI had made it. With AI on, the next tick can change it again. A mob with `NoAI` keeps its pose, but its counts still run. In this example a panda sits down and sneezes about half a second later.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_states.{PandaEdit, PandaState}

pub fn sneeze_soon(ctx: LiveCtx, panda: Entity) ! AbiError {
    let now = try PandaState.read(ctx, panda)
    if now.rolling or now.sneezing { return }
    let edit = PandaEdit { sitting: some(true), sneezing: some(true), sneeze_ticks: some(10) }
    try edit.apply(ctx, panda)
}
```

`PandaEdit` and `FoxEdit` change only the fields you choose. Pass a `LIVE_FIELD_*` from the table to `MobState`. For example, `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` lays a cat down. `is_on` reads whether one is on, and `count` reads a number.

| Mob | Read and change | Read only |
| --- | --- | --- |
| Panda | `PandaState`, `PandaEdit` | |
| Fox | `FoxState`, `FoxEdit` | |
| Sniffer | `SnifferState` | |
| Copper golem | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| Llama | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| Allay | `AllayDance` | |
| Bat | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| Dolphin | `dolphin_treasure`, `lead_dolphin` | |
| Frog | `frog_tongue`, `aim_frog_tongue` | |
| Cat | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| Wolf | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| Horse, donkey, mule, undead horse | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| Polar bear | `LIVE_FIELD_REARING` | |
| Camel | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| Nautilus | `LIVE_FIELD_DASHING` | |
| Axolotl | `LIVE_FIELD_PLAYING_DEAD` | |
| Strider | `LIVE_FIELD_SHIVERING` | |
| Turtle | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| Cod, salmon, tropical fish | | `School` |
| Sheep, mooshroom, bogged, snow golem | | `LIVE_FIELD_SHEARABLE` |
| Sulfur cube | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| Any mob | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| Enderman | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| Guardian | `Laser` | `LIVE_FIELD_MOVING` |
| Evoker | `Spell`, `wololo_target`, `set_wololo_target` | |
| Illusioner | `Spell` | |
| Witch | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| Witch, illagers, ravager | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| Piglin | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| Pillager, vex, ghast | `LIVE_FIELD_CHARGING` | |
| Wither | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| Creaking | | `LIVE_FIELD_ACTIVE` |

A panda stops rolling after 32 ticks, and eats only while it sits and holds something. A fox with AI and no living target stops crouching and tilting its head on its next tick. An axolotl with AI plays dead for 200 ticks. A horse stays on its hind legs until you turn `LIVE_FIELD_REARING` off, someone mounts it or it rears by itself. Turning `LIVE_FIELD_DASHING` on starts the cooldown but gives no push. Use `live_entity_motion` for that. `SnifferState.Digging` drops a seed after 120 ticks. `GolemState` only moves a copper golem's arms, not the items.

To dance, an allay needs its AI and a jukebox less than 10 blocks away. The jukebox doesn't have to be playing. `AllayDance.start` gives `bad_argument` for any other block, and `conflict` for an allay without AI or in a panic. The allay stops by itself once the jukebox stops playing, breaks or is too far away.

`Caravan.join` takes a llama out of its caravan and puts it right behind another. It gives `conflict` if there's a llama there already, and `bad_argument` if the caravan would become a ring. If any of the llamas that change is protected, nothing changes. Joining doesn't set a llama walking. One that already follows a caravan goes on behind its new head while the llama at the front is on a lead.

A bat often picks another block by itself, so call `fly_bat` each tick to lead it. `aim_frog_tongue` only points the tongue and eats nothing. A dolphin that's fed looks for a new treasure as it sets out.

A guardian's attack counts from -10. Its laser comes on at 0 and hits at 80, or at 60 for an elder guardian. `Laser.set_ticks` moves the attack on or back, and `Laser.turn` only shows or hides the laser. Without a target, setting the ticks or turning the laser on gives `conflict`. A witch's `LIVE_FIELD_DRINKING_TICKS` can change only while it drinks.

`Spell.show` raises an illager's arms in the spell's color and casts nothing. `set_wololo_target` takes a living sheep and counts only while the evoker casts that spell. A piglin stops dancing early if it finds something to fight. A wither's side heads shoot at whom you aim them at while they're in sight within 30 blocks. Its middle head goes back to the wither's own target on the next tick.

`mob_target` gives none for a target the mob can no longer attack, such as a player who switched to creative mode. A wither goes through portals only once you turn `LIVE_FIELD_PORTALS` on. That isn't saved, so it's off again when the wither comes out on the other side.

## Calls

Every call that takes an entity can also fail with `stale_handle` for one that's gone and `bad_handle` for a handle that isn't an entity's. The calls that change something need `world_write`, and an entity a call spawns can be changed later in that same call.

| Call | Does | Fails with |
| --- | --- | --- |
| `entity_snapshot(entity)` | Reads the entity, as above. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Reads the current source and optional stack. | `out_of_region`, `bad_argument` for other types, `unsupported` or `wrong_phase` when the call lacks the view, `budget_exceeded` above 1 MiB. Returns `conflict` if another worker owns the entity. |
| `entities_in_box(world, box)` | Players in join order, then non-players in entity ID order. | `out_of_region` where any chunk of the box is outside the region. `bad_argument` for a box the wrong way round or over 1024 chunks. `stale_handle` for a world that isn't loaded. |
| `entity_filter(spec)` | The filter for what `spec` asks for, an NBT compound with `types`, `type_tag` and `category`, each optional. The same `spec` always gives the same filter. [`@entity_filter`](events.md#entity-filters) calls it. | `bad_argument` for an unknown key or category or a value of the wrong type. `bad_layout` for bytes that aren't an NBT compound. `budget_exceeded` past 64 filters in one plugin. `not_found` after load for a filter the plugin never made. |
| `entity_matches(entity, filter)` | Whether an entity, a player or not, passes a filter. | `bad_handle` or `stale_handle` for a filter that isn't the plugin's. `out_of_region`. |
| `entity_spawn(world, kind, at, nbt)` | Queues a summon in this region, as `/summon` does, and returns its handle. `nbt` is an NBT compound of extra data, or empty. | `denied` for a type that can't be summoned, or one that peaceful difficulty doesn't allow. `bad_argument` for a position outside the world, `nbt` with `Passengers`, or a tag that isn't a compound. `bad_layout` for bytes that aren't one NBT tag. `bad_handle` for `kind` that isn't an entity type. `stale_handle` for a world that isn't loaded. `out_of_region`. `wrong_phase` in a `mob_ai` call, and in a `"player_death"` handler when the death happens during the entities' tick. |
| `entity_remove(entity)` | Removes a non-player without killing it or dropping items. | `denied` for a player. `out_of_region`. |
| `entity_teleport(entity, to)` | Teleports a local entity. A player's teleport out of the region passes through the barrier. | `bad_argument` for a position outside the world or an angle that isn't finite. `bad_handle` or `stale_handle` for the world. `denied` in a `"player_teleport"` handler. `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Sets the velocity, in blocks per tick. | `bad_argument` for an axis that isn't finite or is over 10 either way. `out_of_region`. |
| `entity_swing(entity, hand, kind, duration, to_self)` | Queues a swing without resetting attack strength. The main hand is 0 and the off hand is 1. The kind is 0 for none, 1 for a whack or 2 for a stab. The duration is in ticks. Set `to_self` to include the player. The call succeeds without a swing during the first half of an earlier one, or if the item in the player's hand doesn't swing. A swing can't be ended early, so a long one hides the entity's other swings for half its length. | `bad_argument` for a nonliving entity, an unknown hand or kind, or a negative duration. `out_of_region`. |
| `projectile_hit_entity(projectile, target, use_point, at)` | Asks a projectile to hit another entity. The server checks both entities, their chunks, the region and protection again before `projectile_hit`. Cancelling the hit lets the projectile pass that target. Nothing happens when the projectile couldn't hit the target in flight: an item or a marker, a player its owner may not hurt, an arrow stuck in a block, or a trident that has dealt its damage. A supplied point sets where the landing game event occurs. It does not move the projectile or advance its flight. | `bad_argument` for a non-projectile, a self-hit or an invalid point. `out_of_region` for different worlds or a point outside the region. |
| `entity_damage(entity, amount, source, attacker)` | Deals damage under the server's damage rules, as `/damage` does. `source` is a damage type and `attacker` a mob in this region, or the null handle for none. No player is credited, though a mob a player hurt in the last 100 ticks still counts as their kill. | `bad_argument` for an amount that's negative or not finite, a `source` that isn't a damage type, or an attacker that's a player or a tame animal with an owner. `out_of_region`. |
| `entity_damage_with(entity, amount, source, context)` | Queues a hit with a `DamageSource`. Set `damage_type` to a damage type's handle. Set `direct` for a dealer, `attacker` for its cause and flag 512 for a position. Other flags and `reserved` must be zero. Send a network NBT compound of at most 4096 bytes. The hit still lands if `direct` or `attacker` is gone by then, such as a snowball after its own hit. API 1.128. | `bad_argument` for an invalid source, amount or length. `bad_layout` for invalid NBT. `out_of_region`. Unavailable in a mob's own turn. |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | Queues a visible hit without damage or knockback. Choose one viewer per call or use `none` for all players tracking the entity. Players don't track themselves, so set `to_self` to show it to the hit player as well. `yaw` is where the hit comes from, clockwise from the front in degrees. It tilts the hit player's own camera, and everyone else sees the same animation at any angle. | `bad_argument` for a nonliving entity or a nonfinite angle. `stale_handle` for a viewer who left or is dead. `out_of_region` if the entity or viewer is outside the region. |
| `entity_heal(entity, amount)` | Heals up to maximum health. | `bad_argument` for an amount that's negative or not finite. `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Adds a mob effect. `duration` is ticks, or -1 for no end. `flags`: 1 ambient, 2 show particles, 4 show the icon. | `bad_argument` for a duration of 0 or below -1, an amplifier outside 0 to 255 or another flag. `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Removes a mob effect. | `bad_argument` for something that isn't a mob effect. `out_of_region`. |
| `entity_nbt_read(entity)` | The entity's NBT, as `/data get entity` shows it. | `out_of_region`. `budget_exceeded` over 1 MiB. |
| `entity_nbt_merge(entity, nbt)` | Merges NBT into the entity, as `/data merge entity` does. | `denied` for a player. `bad_layout` for bytes that aren't one NBT tag, `bad_argument` for one that isn't a compound. `out_of_region`. `budget_exceeded` over 1 MiB. |
| `entity_nbt_remove(entity, name)` | Removes one field when the change runs. `CustomName` takes a name off, for example. Dots are literal. A missing field does nothing. The entity may save a default next time. Removing a dropped item's `Item` deletes it. | `denied` for a player or for `id`, `UUID` or `Pos`. `bad_argument` for an empty name or more than 65535 bytes. `out_of_region`. |

The changes also return `wrong_phase` where a call can't change entities, such as a permission check. In a `"mob_ai"` call, those to an entity that's already there work only on the mob that acts ([Mob AI](providers.md#mob-ai)).

Reads include player NBT and custom entities' retained keys. Merges preserve the entity's UUID and, like the command, cannot change players. Selectors accept registered types, for example `@e[type=my_plugin:wisp]`. A retained key with the same name as a custom data slot supplies that slot's value if it matches the slot's codec.

This plugin puts a glow on every mob within 8 blocks of a bell a player clicks:

```calx
import calcite.{AbiError, BlockBox, BlockPos, Entity, REGISTRY_MOB_EFFECT, RegionCtx, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "bellglow", name: "Bell glow", version: "0.1.0")
pub struct BellGlow {
    ring: Ring
}

const LIVING: u32 = 64
const PLAYER: u32 = 128

@on("player_interact_block")
pub fn ring(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let here = try ctx.player_location(player)
    let world = World { raw: here.world }
    let clicked = try ctx.block_state_name(try ctx.block_get(world, at))
    if not clicked.starts_with("minecraft:bell") { return }
    let glowing = try ctx.id_resolve(REGISTRY_MOB_EFFECT, String("minecraft:glowing"))
    let box = BlockBox { min_x: at.x - 8, min_y: at.y - 8, min_z: at.z - 8, max_x: at.x + 8, max_y: at.y + 8, max_z: at.z + 8 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & LIVING == 0 or near.flags & PLAYER != 0 { continue }
        try ctx.entity_add_effect(Entity { raw: near.entity }, glowing, 200, 0, 0)
    }
}
```

It needs `events` and `world_write`. Near the edge of a region the box can reach past it, and `entities_in_box` then fails with `out_of_region`.

## Entity templates

`EntityTemplate.parse(ctx, text)` reads up to 64 KiB of SNBT with at most 64 levels of nesting. Use `EntityTemplate.from_nbt(ctx, tag)` for a compound you already have. Both resolve the string `id` as an entity type. `id()` gives the full name and `nbt()` returns a fresh copy. You can keep the template between calls.

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

Supply the position when spawning. Templates reject `Pos`, `leash` and `RaidId` at the root and reserve `UUID`, `UUIDMost`, `UUIDLeast`, `Passengers`, `Riding` and `RootVehicle` at every depth, even in custom data. Other references, such as an owner, a team or a brain's memories, are copied as they are.

`spawn` resolves the name again and calls `entity_spawn` in a region, or on the server with `whole_world`. It needs `world_write`. An ID alone keeps the usual spawn defaults. Parsing doesn't check whether the type can be summoned. Each accepted request reserves a new handle. The world can still refuse the spawn after the call.

## Displays and interactions

`calcite.displays` edits saved entities for everyone tracking them. Use `RegionCtx` or `ServerCtx` with `whole_world`. Spawns and edits require `world_write` and take effect at step end. Use a virtual object for a view that only one player sees.

`DisplayState.read` gives the transformation, lighting and content. A display’s width and height control culling. An interaction’s dimensions change its hit box. `Interaction.read` also gives the last attack and use, each with a player UUID and game tick when present.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayContent, DisplayEdit, DisplayState, InteractionEdit}
import calcite.kit.{Text}

pub fn label(ctx: RegionCtx, panel: Entity, button: Entity, name: String) ! AbiError {
    let current = try DisplayState.read(ctx, panel)
    let DisplayContent.Text(_, previous) = current.content else return
    var style = previous.copy()
    style.shadow = true
    try DisplayEdit { text: some(Text.plain(name)), style: some(style) }.apply(ctx, panel, 0)
    try InteractionEdit { response: some(true) }.apply(ctx, button)
}
```

The last argument of `DisplayEdit.apply` starts interpolation with a fresh delay in ticks. The server sends this delay to viewers and leaves it out of the save. `teleport_duration` takes 0 to 59 ticks. `Brightness` sets block and sky light from 0 to 15 each. `clear_brightness` removes the override, so the world lights the display again. The editor rejects negative dimensions and durations, nonfinite transforms and zero-length rotation quaternions.

`DisplayEdit.update` uses `entity_display_update` to queue settings for one existing display without reloading its content. It requires `world_write`. This example returns the previous start delay and replaces the transform with a uniform scale of 2.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayEdit, interpolation_delay}

pub fn resize_display(ctx: RegionCtx, panel: Entity) -> i32 ! AbiError {
    let previous = try interpolation_delay(ctx, panel)
    let matrix: [f32; 16] = [
        2.0, 0.0, 0.0, 0.0,
        0.0, 2.0, 0.0, 0.0,
        0.0, 0.0, 2.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
    ]
    let edit = DisplayEdit { interpolation_duration: some(10) }
    try edit.update(ctx, panel, some(0), some(matrix))
    return previous
}
```

Supply at least one setting. Leave out `text`, `block`, `style` and `item_display`. For `matrix`, pass 16 `f32` values in row-major order and omit `transformation`. Use `clear_brightness` to restore world lighting and set `glow_color_override` to `some(-1)` to clear the color.

`interpolation_delay` calls `entity_display_delay` to read the signed start delay the server tracks in ticks. The client’s remaining time is unknown. Without `start_interpolation` the client keeps its start time. Changes to `width`, `height`, `view_range`, `glow_color_override` and `teleport_duration` then leave a running animation alone. Changes to the transformation, `billboard`, `brightness`, the shadow settings or `interpolation_duration` make it jump. To change those part way through, pass `some(0)` as the delay and set `interpolation_duration` to the ticks that are left. `DisplayEdit.update` also takes a display the same call spawned, or one an `entity_spawn` handler is told about. Any explicit delay restarts it, even another zero. Allow one tracking update between setting `teleport_duration` and moving the display.

`entity_display_update` takes an unnamed NBT compound up to 4096 bytes. Use the saved field names plus the optional int `start_interpolation`. `interpolation_duration`, `teleport_duration` and `glow_color_override` are ints. `billboard` is a string. `view_range`, `shadow_radius`, `shadow_strength`, `width` and `height` are finite, nonnegative floats. For `brightness`, send a compound with ints `block` and `sky` or the byte `0b` to clear it. `transformation` takes a list of 16 floats in row-major order or a compound with four float lists. `translation` and `scale` take 3 values each, and `left_rotation` and `right_rotation` take 4 each.

Use `DisplayEdit.spawn` with `DisplayKind.Item(some(stack))` for an `ItemEdit`. Later edits can change `item_display` and keep the stack. Merging item components cannot reliably replace a whole stack. For a block display, supply a resolved `BlockData`.

## For the whole server

A plugin granted [`whole_world`](calling-the-host.md#the-whole-world) can ask for more in its server calls: more of what an entity is, and most of what the game does to one. These calls take an entity in any world, a player too, and read the server as it is right now. Anywhere else they return `wrong_phase`.

| Call | Does | Fails with |
| --- | --- | --- |
| `entity_body(entity)` | What the entity is that its saved data doesn't say, as an NBT compound, below. | `stale_handle`. |
| `entity_attribute(entity, attribute)` | An attribute as an NBT compound: `base`, `value`, with every modifier, and `modifiers`, each with its `id`, `amount` and `operation`. `made` is 0 while nothing has asked the game for the entity's own one, so clients haven't heard of it. | `not_found` for one it doesn't have. |
| `world_entities(world)` | An `EntitySnapshot` of every entity loaded in the world: players in join order, then the others in entity ID order. | `stale_handle` for a world that isn't loaded. |
| `entity_act(entity, act, with)` | Does one of the [acts](#acts) below to the entity. | `bad_argument` for an act there isn't. `denied` for an entity that `set_guards` protects. |
| `world_act(world, act, with)` | Does one that's about a world. | `bad_argument`. |

`entity_act` and `world_act` need `world_write`. This command takes two hearts from a player whatever they wear, and the one who runs it is the attacker:

```calx
import calcite.{Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text, from_bytes, to_bytes}
import std.nbt.{Tag}

@plugin(id: "strike", name: "Strike", version: "0.1.0", api: "1.900")
pub struct StrikePlugin {
    strike: Strike
}

@command("strike")
pub fn strike(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can strike.")
    var with = LinkedMap<String, Tag>()
    with.insert(String("type"), Tag.String(String("minecraft:player_attack")))
    with.insert(String("amount"), Tag.Float(4.0f32))
    with.insert(String("final"), Tag.Float(4.0f32))
    with.insert(String("by"), Tag.Long(i64.wrap((try ctx.player_entity(me)).raw)))
    let answer = try ctx.entity_act(try ctx.player_entity(target), String("hurt"), to_bytes(Tag.Compound(with)))
    let name = try ctx.player_name(target)
    if let Tag.Compound(said) = try from_bytes(answer) {
        if let Tag.Byte(1) = said["dead"] { return Text.plain("{name} is dead.") }
    }
    return Text.plain("{name} was struck.")
}
```

### What an entity is

`entity_body` has these keys, and leaves out those that aren't about the entity:

| Key | Holds |
| --- | --- |
| `number` | The ID it has in packets. |
| `box` | Its bounding box: the lowest corner's `x`, `y` and `z`, then the highest one's. |
| `eyes` | How high its eyes are above its feet. |
| `pose` | Its pose, such as `standing`. |
| `ticks` | How long it has lived, in ticks. |
| `vehicle`, `passengers` | What it rides and what rides it, by UUID. |
| `target` | Whom a mob is after, by UUID. |
| `killer` | The player who hurt it last and would be credited with its death, by UUID. |
| `camera` | What a spectator looks out of, by UUID. |
| `item`, `hand`, `using`, `used` | The item it's using, the hand, 0 main and 1 off, and the ticks left and, for a player, gone by. |
| `last_damage`, `no_damage_ticks` | How hard it was last hurt, and for how many ticks a blow that's no harder does nothing. |
| `attack_ticks` | The ticks since a player last hit. Their next hit is weaker if they're few. |
| `arrows`, `stingers` | How many stick in it. |
| `flags` | A list of those that are so: `water`, `lava`, `rain`, `snow`, `bubbles`, `climbing`, `gliding`, `swimming`, `sneaking`, `sprinting`, `jumping`, `blocking`, `glowing` and `invisible`. |

### Acts

An act is a word and an NBT compound of what it needs, whose keys can be left out where nothing else is said. An entity in it is its handle as a long, `at` and `to` are lists of three doubles, `pos` is an int array of three, and a text is a component's NBT.

An act is done at once, so what the call reads next has it, after what the call staged for entities before it. It stays done if the call fails later, and plugins don't get events of it, except that what it spawned fires `"entity_coming"` once the call has ended. Where another plugin handles `"entity_damage"`, `hurt` waits for that too, so they can stop it. So does `break_block` where another plugin handles `"block_break"`. With `after` in the compound it's done when the call has ended, and plugins do.

In an event's handler the server is in the middle of a step, so there an act is done as the step ends, and the answer is `{later:1b}`. `"server_started"`, `"server_stopping"`, `"restart_handoff"` and `"player_join"` are different: acts are done at once there. So is `break_block` in a `"block_break"` that can still be cancelled, where no other plugin listens to breaks: that block goes first. A native plugin's acts always wait for its call to end.

These are for any entity:

| Act | Does | Takes |
| --- | --- | --- |
| `set` | Changes its saved data. | `patch`, a compound that's merged into it, and `remove`, a list of keys that go first, so a key in both is replaced. For a player only what the game keeps apart from items, places and abilities, such as `Health`, `Fire`, `Air`, `Tags` and `data`. With `lasts` 1, what `set` changed of a player stays when they respawn, and so do their walking and flying speed and their portal cooldown. |
| `attribute` | Changes an attribute. | `attribute`, and one of `base`, a double, `reset`, `add`, a modifier's ID with its `amount` and `operation`, or `remove`, a modifier's ID. A modifier added with `keep` 0 isn't saved. `register` gives the entity one its type hasn't, with the attribute's own default. One it has starts anew. `make` has the game make the entity's own one, unchanged, and tell clients of it. With `resend_health` 1 a player's client gets their health, food and experience again in that tick, once, also where nothing changed. |
| `hurt` | Deals damage. Answers `hurt` and `dead`. | `amount`, `type`, a damage type, `by`, the attacker, `direct`, what hit it, such as an arrow, and `at`, where it came from. `final` is what's taken in the end, whatever protects it. With `told`, the plugin's own `"entity_damage"` handlers don't run for it. |
| `kill` | Kills it. With `quiet` it isn't hurt first, so plugins hear of its death and not of any damage. | `type`, and `quiet`, 0 or 1. |
| `heal` | Gives it health back. The other plugins are asked first with `"entity_heal"` and can change or stop it. | `amount`, the most health it can have, `most`, the `health` it has where it's neither a mob nor a player, and a `reason`, `plugin` without one. |
| `teleport` | Moves something that isn't a player. The other plugins are asked first with `"entity_moved"` and can send it elsewhere or stop it. `entity_teleport` moves it without asking. | `to` as three numbers, `world`, `yaw` and `pitch`. |
| `effect`, `remove_effect` | Gives a mob effect, or takes one. Answers `changed`. | `id`, `duration` in ticks, `amplifier` and `flags`, as `entity_add_effect` has them. `remove_effect` without an `id` takes all. With `told`, the other plugins are asked first and can stop it, `"player_effect_give"` for a player and `"effect_apply"` for a mob. |
| `air` | Sets how much air it has. The other plugins are asked first with `"entity_air"` and can change or stop it. | `air`, in ticks. |
| `ride` | Has it get on something, or off. Returns `conflict` where it can't. | `on`, or nothing to get off. With `told`, the other plugins are asked first with `"entity_mount"`, and about what it gets on right after, `next`, too. `leaves` goes with it where a player gets off. If `leaves` is the handle of what they ride and the same call removes that, it only goes once the others have heard. With `quiet`, no plugin hears of it. With `free`, only one that rides nothing gets on. `goes` is for a player who's teleported right after getting off. |
| `state` | Changes what it's doing. | `sneaking`, `sprinting`, `gliding`, `swimming`, `jumping`, `glowing`, `invisible` and lightning's `visual_only`, 0 or 1, `no_physics` to go through blocks, a player until their next tick, `no_damage_ticks`, `last_damage`, `attack_ticks`, `arrows` and `stingers`, `velocity`, its motion as a list of three numbers, which a hit adds its push to where it's set in the hit's event, and the words under [States](#states). |
| `swing` | Swings a hand. | `hand`, and `kind` and `duration` as `entity_swing` has them. |
| `raid` | Marks a raider for a raid, or for none. It joins no wave, so the raid's bar and its list of raiders stay as they are. A raider in a wave leaves it first. Returns `conflict` where it can't leave right now. | `raid`, the raid's number. Without it, the raider is marked for none. |
| `sight_range` | Has it seen from that far off, as far as a player's view goes, till its chunk unloads. Without `blocks` it's as far as its type says again. | `blocks`. |
| `event`, `animate`, `hurt_look` | Shows those who see it an entity event, an animation or the red tilt of being hurt. | `event`, `action` or `yaw`. |
| `by_default` | Whether players see it whom no plugin showed or hid it from, which is saved with it. Gives `changed`, the UUIDs of the players whose sight of it that changed, in the order they joined. | `on`, 0 or 1. |
| `target`, `attack` | Has a mob go after something, or hit it once. `attack` also has a player hit it, by the rules of a click of theirs but from any distance. | `to`. Without it, `target` has the mob let go. |
| `shoot` | Has a mob that shoots or throws do so at somebody, on its next turn. | `entity`, and `power`, how far a bow is drawn, 1 if left out. |
| `blink` | Has an enderman teleport. Answers `moved`. | `entity`, to get near somebody, or nothing for anywhere within 32 blocks. |
| `burst` | Has a thrown potion splash or a wind charge burst where it is, after which it's gone. | |
| `arrows` | Sets how many arrows stick in a mob or a player. With `told`, the other plugins are asked first with `"entity_act"`. Without it, no plugin hears of it. | `count` and `told`, 0 or 1. |
| `hit` | Has an arrow, something thrown, a fireball or a fishing hook hit an entity, as if it had flown into it. | `entity`, and `at`, where it's hit, three numbers, where the projectile is if left out. |
| `pull` | Pulls what a fishing hook has caught toward whoever cast it. Refused if it has caught nothing. | |
| `retrieve` | Has whoever cast a fishing hook reel it in. Answers `wear`, how much that would wear the rod, which isn't worn by it. | `hand`, the hand with the rod, 0 main and 1 off, 0 if left out. |
| `explode` | Has a minecart with TNT blow up at once. | `power`, how strong the blast is, 4 if left out. Or `speed` in blocks per tick, for the blast the cart itself makes when it hits something that fast. |
| `sleep`, `wake` | Has a villager lie down in a bed, or get up. Answers `slept` or `woken`. | `pos`, the bed's block. |
| `drink` | Has a witch drink a potion. | `item`. |
| `swallow`, `ignite_cube` | Has a sulfur cube swallow an item, or lights the block it holds. Answers `did`. | `item`, or `soon`, 1 for a short fuse. |
| `disturb` | Has a warden that's angry at nobody go and look at a block. | `pos`. |
| `rouse` | Has a creaking come alive against a player, or stand still again. | `entity`, or nothing. |
| `school` | Has a cod, salmon or tropical fish swim after another, or no longer. | `entity`, or nothing. |
| `walk` | Has a mob walk somewhere. | `to` and `speed`. Without `to` it stops. Answers `goes`, whether there's a way. |
| `look` | Has a mob look somewhere. | `at`, and `turn` and `tilt`, how many degrees a tick it turns and how far it tilts its head at most. |
| `use` | Has it use what it holds. | `do`, which is `start`, `stop` or `finish`, `hand`, and `ticks`, how long is left. |
| `wear` | Wears down what it holds or wears, as using it does. | `amount` and `slot`: 0 main hand, 1 off hand, 2 to 5 feet to head, 6 body, 7 saddle. |
| `pickup` | Shows it picking up an item, which stays where it is. | `entity`, the item, and `amount`. |
| `shear` | Shears a mob, which drops what it would. | |
| `zombify` | Turns a villager into a zombie villager. Answers its `uuid`. | |
| `trades` | Changes what a villager sells. Answers `added`, how many trades it got. | `do`, which is `restock`, `demand` to only work out its prices anew, `add` or `levels`, and `amount`, how many trades of its level or how many levels up. `make` has a villager or a wandering trader that nobody has asked yet make what it sells now, and `added` is how many trades that is. |
| `memory` | Has the brain of a mob that has one remember something, or forget it. | `name`, such as `minecraft:home`, `value` as saves have it, or none to forget, and `ticks`, how long it remembers, for good if left out. |
| `combat` | Changes the hurts a player or a mob keeps of the fight it's in, which its death message is made of. | `reset`, 1 to forget them all, `entries`, those to keep instead, and `add`, one more, each as `get_combat` has them. |
| `goals_out` | Takes goals out of a mob for as long as it's loaded: those of a `name`, those that take one of the `controls`, or all. | `name`, as `get_goals` has it, and `controls`: 1 moving, 2 looking, 4 jumping and 8 its target, added up. With `priority` only those of that priority. |
| `goal` | Keeps a place among a mob's goals for one the plugin runs itself. While it `wants` to run and has its controls, no goal of a greater `priority` number gets them. | `id`, a number the plugin picks, `priority`, `controls` and `wants`. `gone` gives the place up. `firm` keeps others from taking its controls while it runs. With a `name` it's one of Minecraft's own, such as `PanicGoal`, which the server runs, made from `speed`, `interval`, `chance`, `distance`, `up`, `within`, `start`, `stop`, `area`, `radius`, `of` and yes or no in `level`, `checks_idle`, `follows_unseen`, `alerts` and `must_see`. `of` lists the kinds it looks for, `mobs` for every one. |
| `move` | Moves a mob at once, as far as the blocks in its way let it. | `by`, three doubles. |
| `travel` | Moves a mob the way it moves in its tick, through water and air and onto steps, with its `speed`. | `by`, three doubles: sideways, up and forwards. |
| `jump` | Has a mob jump off the ground as its kind does it, wherever it is. | |
| `run` | Runs one part of a mob's turn now, for a plugin that keeps its AI off with `NoAI` and moves it itself, with `travel` after it. | `part`: `navigation`, `moves`, `look`, `jump` or `body`. With `as`, `moves` runs as `walking`, `flying` (`tilt` and `hovers`) or `swimming` (`tilt`, `turn`, `in_water`, `out_of_water` and `held_up`), and `look` as `walking` or `swimming` (`turn`), in place of the way its kind does it. |
| `gets_about` | Has a mob find its way in another way than its kind does, until it's loaded again. It drops the path it's on. | `way`: `ground`, `flying`, `swimming`, `amphibious` or `climbing`. `costs`, what path types cost while it looks for a path, such as `{walkable: 0.0f}`. `way` can also be `own`, its kind's again. |
| `path_costs` | Changes what path types cost a mob, until it's loaded again. | `costs`, a compound of path types, such as `water_border`, and floats. Below 0 it keeps out of them. |

These are for players:

| Act | Does | Takes |
| --- | --- | --- |
| `kick` | Disconnects them. | `reason`. |
| `say` | Says something in chat in their name, so plugins hear of it, with `by_plugin`. Clients get it as a message without a sender, and it never counts as spam. With `told`, the plugin's own handlers of `"player_chat"` aren't asked, and where no other plugin listens it's said before the call goes on. | `text`, up to 16,384 characters, `told`, 0 or 1, and with it `shown` and `excluded_recipients` as the event has them. |
| `unknown_command` | Tells them of a line they were given to type that no command has, or only half of. With `told`, the plugin's own handlers of `"unknown_command"` aren't asked, and the others are asked first. | `line`, without the `/`, `told`, 0 or 1, and `message`, a text component, as `command_check` gives it in `unknown`. Without it nothing's said. |
| `respawn` | Has them respawn if they're dead, once the call is done. To have it during the call, `ask` first: that finds where and answers `world`, `at`, `yaw`, `pitch`, `kind` and `missing` as `player_respawn` has them, or `later` if it has to wait until the call is done. Then `go` has them there. Your own `player_respawn` handler isn't asked that way, only other plugins'. | `ask` or `go`. With `go` also `world`, `at`, `yaw` and `pitch`, to have them somewhere else. |
| `respawn_point` | Sets where they respawn, or forgets it. With `told`, the other plugins are asked first with `"player_spawn_set"`. | `pos`, `dimension`, `yaw`, `pitch`, `forced` and `told`. |
| `sleep`, `wake` | Puts them to bed, or gets them up. `sleep` answers `slept`. | `pos`, and `forced` to sleep whatever the time. |
| `sleep_ignored` | Lets the night pass without them. | `on`. |
| `open_sign` | Opens the editor of a sign in their world, once the call is done. | `pos`, and `front`, 0 for the back. |
| `camera` | Has a spectator look out of something. | `to`, or nothing for their own eyes. |
| `stat` | Sets a statistic. | `kind`, `value` and `count`. |
| `cooldown` | Sets how long an item can't be used. | `group` and `ticks`. |
| `mend` | Mends what they have on with experience. Answers how much is `left`. | `amount`. |
| `active` | Counts as something they did, against `player-idle-timeout`. | |
| `break_block` | Breaks a block with what they hold, as if they had mined it. Answers `broke`. With `told`, the plugin's own handlers of `"block_break"` aren't asked, and where other plugins listen the block breaks as the call ends, without an answer. With `holds`, what drops is held back in the call: the answer has its number, `held`, and the items, `drops`, till `drop_held` or the end of the call. Where the block breaks after the call, the plugin's handlers are asked about the drops then, with the event's `told`. With `wears`, 0 or 1, the tool's wear is held as well: the answer has it as `wear`, before enchantments, till `wear_held`. | `pos`, `told`, 0 or 1, `holds`, 0 or 1, and `freed`, 1 to break it whatever they hold, for one that `get_break` says is `refused`. `drops` and `xp` are what the plugin's own handlers made of the break, and come in place of the block's. |
| `drop_held` | Lets what `break_block` held back fall. Whatever is still held as the call ends falls as it was, its experience too. | `held`, the number, and where they're to be others, `drops` and `drop_data` as `"block_break"` has them. |
| `wear_held` | Has the tool wear for a block that `break_block` broke with `wears`, once the plugin's own handlers have had their say. Other plugins that listen to wear are asked as the call ends, and it wears then. Wear that's still held as the call ends comes after it. | `held`, the number, and `amount`, what's left of the wear, 0 for none. |
| `view_distance` | Sets how many chunks away they're sent, up to what the server sends. | `chunks`, or 0 for as many as the server has it. |
| `simulation_distance` | Sets how many chunks away from them the world ticks, whatever the server's own distance is. | `chunks`, from 2 to 32, or 0 for as many as the server has it. |
| `save` | Saves them now. | |
| `commands` | Sends them their commands again. | |
| `show_slots` | Tells their client at once what is in slots of their inventory, as Paper does when a plugin sets them. What really changed is sent once more after the call. It does nothing for a plugin that doesn't follow Paper. | `slots`, an int array: 0 to 40, 41 for their body, 42 for their saddle and -1 for the cursor. With `open`, the menu they have open tells it, and nothing is sent again. |
| `hide` | Hides a player or an entity from them, or shows it. That lasts until the plugin goes, or until who's hidden leaves or is unloaded. With a name under `by` it counts for a plugin of that name, and stays when your plugin goes. Gives `changed`, whether that changed what they see. | `uuid`, `on` and maybe `by`. |
| `list` | Keeps a player off their tab list, or puts them on it. | `uuid` and `on`. |
| `tab_name`, `tab_order` | Sets their name in the tab list, or their place. | `name` or `order`. |
| `display_name` | Sets the name chat and other plugins show them by until they leave, or without `name` their own again. | `name`, and `end`, the `§` codes a text ends with. |
| `tab_text` | Sets the text above and below their tab list until they leave, one for all plugins. Without one of the two that one goes, or stays with `keep` 1, and an empty compound takes it away. With `again` it's only sent once more, if it has been set that many times. Gives `count`, how often it has been set. | `header` and `footer`, `keep`, and `again`. |
| `transfer` | Sends them to another server. | `host` and `port`. |
| `store_cookie` | Leaves bytes with their client. | `key` and `value`, up to 5120 bytes. |
| `completions` | Changes what chat completes for them. | `action`, 0 add, 1 remove and 2 set, and `words`. |
| `add_pack`, `remove_pack` | Offers a resource pack, or takes one away. | `id`, `url`, `hash`, `required` and `prompt`. Without an `id` all go. |

These are for the players a plugin made with `player_add`, who have [no client](players.md#players-without-a-client). `bad_argument` for any other player. All but `leave` are done when the call has ended, in order with what else it asks of them, so plugins get the events of what comes of it.

| Act | Does | Takes |
| --- | --- | --- |
| `tick` | A tick of theirs, which is what a client's connection gives the others: they move, breathe, eat and get hurt. They wait while the chunk they're in isn't loaded. | The keys they hold in it: `forward` and `sideways`, floats from -1 to 1, with left above 0, and `jump`, 0 or 1. |
| `place` | They are somewhere else in their world, or turned another way, and move on as they did. No event. | `at`, three doubles, `yaw` and `pitch`. What's left out stays. |
| `options` | What a client would say of itself. The chunks they keep loaded go by `view_distance`, 2 until you set it, and by the server's own. `"client_options"` comes of a change. | `locale`, `view_distance`, `chat_visibility`: `full`, `system` or `hidden`, `chat_colors`, `skin_parts`, a bit for each, `main_hand`: `left` or `right`, `text_filtering`, `server_listing` and `particles`: `all`, `decreased` or `minimal`. What's left out stays. |
| `click` | A click or a key, as if it came from their client: the same rules and the same events. A client tries both hands on what it points at, and then alone, till one does something. Ask for all of them in that order, and those after the first that does something are left out. | `do`: `use_block`, `use_item`, `use_entity`, `attack`, `punch` for the swing that goes with it, `dig` to start on a block, `stop_digging`, `dug` once it's through, `release` to let go of the item they use, such as a bow, `stop_using`, `swap_hands`, `drop`, `drop_all`, `stab`, or `loaded`, as nothing else counts in their first three seconds without it. `pos` and `face` for a block, `cursor`, the point clicked, from the block's corner or the entity's feet, `entity`, and `hand`, 1 for the other one. |
| `leave` | They leave and are saved. Nobody is told in chat, though `"player_quit"` has the message. The call no longer finds them, and the event comes in the next tick. | |

And these only change what a player's client shows, until the server next sends the real thing:

| Act | Shows | Takes |
| --- | --- | --- |
| `show_block`, `show_blocks` | Other blocks. | `pos` and `state`, or `blocks`, an int array of `x`, `y`, `z` and state for each. |
| `show_tile` | Other data in a block entity. | `pos`, `type` and `data`. |
| `show_sign` | The editor of a sign that doesn't have to be there. What they write comes back as `"sign_written"`. | `pos`, and `front`, 0 for the back. |
| `show_crack` | A block being broken. | `pos`, `id`, a number for each block shown, and `stage`, 0 to 9. |
| `show_level_event` | A level event. | `pos`, `event` and `data`, or `record`, the item of the disc whose song an event takes. |
| `show_map` | What's on a map. | `map`, `scale`, `locked`, `icons`, each with `type`, `x`, `y`, `rotation` and maybe `name`, and `x`, `y`, `width`, `height` and `colors`, the part of the picture that changes. |
| `show_experience` | Another experience bar. | `progress`, `level` and `total`. |
| `show_health` | Other hearts and food, or their own again. | `health`, `food` and `saturation`. |
| `health_scale` | Full health as this many points, two for a heart, until they leave. | `scale` and `on`. |
| `compass` | Another place for compasses to point to. | `pos`, `dimension` and `yaw`. |
| `show_effect` | An effect, or with `gone` none. | `entity`, `id`, `amplifier`, `duration` and `flags`. |
| `show_event`, `show_hurt` | An entity event, or the tilt of being hurt. | `entity`, and `event` or `yaw`. |
| `show_sound` | A sound that goes along with an entity. | `entity`, `sound`, its ID, and optionally `category`, as `player_sound` numbers it, `volume`, `pitch` and `seed`. With `at`, three numbers, it stays at that place instead. |
| `show_equipment` | What an entity holds and wears. | `entity` and `slots`, a compound of items. |
| `stop_sound` | Stops sounds. | `sound` and `category`. |
| `game_event` | A game event, such as rain. | `event` and `param`. |

`world_act` has two that do something: `explode`, with `at`, `power`, up to 128, `fire`, `breaks`, 0 to leave blocks alone, and `source`. Without a `source` every block it breaks drops. With one, the game rules for TNT or for mobs decide, and the blast doesn't hurt it unless `hurts_source` is 1. The other, `save`, saves every world as `save-all flush` does, with the files complete when the call returns. `forget_uuid`, with the `name` of a world that isn't open, removes the UUID that Paper kept in its folder. It needs `whole_world` too. `put_player`, with `player`, a UUID, and `data`, all that `get_saved` gives, saves that for a player who isn't online. It comes after whatever their leave still saves. What the server keeps in that file for itself, such as items it has yet to give back, stays as the file has it. It fails with `conflict` for one who is online or joining, with `not_found` for one who has never been here, and with `bad_argument` if the data is another player's or a login couldn't read it. It needs `player_admin` too.

### Looks

An act whose name starts with `get_` only looks and answers with what it found, in an event's handler too. To a native plugin they return `wrong_phase`.

| Look | Answers | Takes |
| --- | --- | --- |
| `get_data` | The entity's saved data. | `keys`, a list, for only those. |
| `get_state` | Those of the words under [States](#states) that it has. | `of`, a list of words. |
| `get_synced` | `values`, a byte array for each value clients have of it: its ID, 1 if it isn't the default or 0, then its serializer's ID and the value as `set_entity_data` has them. | |
| `get_sight_range` | How far off it's seen, in blocks: `blocks` by itself, and `reach` with what rides it. Empty where it isn't tracked yet. | |
| `get_path` | The path a mob is on, or the one it would find: `nodes`, an int array of `x`, `y` and `z` for each, `next`, the one it walks to, and `reached`, whether it ends there. Empty for none. | `to` and `reach`, how many blocks off is near enough. |
| `get_goals` | `goals`, a compound for each of a mob's goals: `name`, or `id` for a plugin's own, `priority`, `controls` and `running`. `targets` says whether it chooses whom the mob is after. Beside them `chooses`, whether goals start and stop in its next tick, which they do in every other one. | |
| `get_dig` | For a sniffer: `can`, whether it may dig where it is, or `at`, a block it could dig at, another each time and left out where it finds none. | `finds`, 1 for `at`. |
| `get_memory` | `value`, what a mob's brain remembers under a name, left out where that's nothing. | `name`. |
| `get_combat` | The fight a player or a mob is in. `entries` are its hurts, oldest first: `type`, a damage type, `cause` and `direct`, the UUIDs of who did it and of what hit it, `amount`, `distance`, how far it had fallen, and `fall`, what it fell off: `generic`, `ladder`, `vines`, `weeping_vines`, `twisting_vines`, `scaffolding`, `other_climbable` or `water`. `significant` is the place of the worst fall among them, `hurting` and `fighting` whether the fight is still on, and whether with somebody, `duration`, how many ticks it has lasted, `last`, how old it was at the last hurt, and `falling`, what it would fall off now. | `message`, to get the `message` its death would have now as well. |
| `get_reward` | `experience`, what a mob would drop now. Some of it is drawn each time. | |
| `get_hangs` | 1, or 0 if a painting or an item frame would fall with this changed. | `Facing` for a frame, `facing` or `variant` for a painting, as each saves them. |
| `get_viewers` | `viewers`, the UUIDs of the players whose clients have it, and `by_default`. | |
| `get_guards` | `guards`, what each kind of protection would take off some damage. | `type` and `amount`. |
| `get_sees` | 1, or 0 where a plugin hides something from the player. | `uuid`. |
| `get_client` | What the server knows of the player's client, such as `brand`, `address`, `input` and `idle_ms`. `loaded` is 1 once it has the world around them. `made` is there, as 1, for a player a plugin made, who has none. `display_name` and `display_end` are there while a plugin has them called otherwise, and with `only` as `display_name` they're all it answers. `header` and `footer` are the texts of their tab list and `tab_count` how often those have been set, and with `only` as `tab_text` they're all it answers. | `only`. |
| `get_respawn` | Where the player's bed or anchor would have them respawn: `dimension`, `at`, `yaw` and `pitch`. | |
| `get_break` | What would keep the player from breaking a block, each there with 1 only where it does: `refused`, that what they hold can't in creative mode, such as a sword, `stays`, that only game masters may, and `barred`, the game mode they're in. With `xp`, also how much experience the block gives, `xp`, found by a trial where nothing keeps them from it, it can give any and no step of the server's is half done. With `drops`, in a `"block_break"`, also what the event's own block gives now, `drops`, if they hold something else by then, as when breaks within that event used their tool up. | `pos`, and `xp` and `drops`, 0 or 1. |
| `get_stat`, `get_cooldown` | `count` or `ticks`. | `kind` and `value`, or `group`. |

And of a world, with `world_act`:

| Look | Answers | Takes |
| --- | --- | --- |
| `get_ray` | The block a line meets first: `at`, `block` and `face`. | `from`, `to`, `solid`, 1 for only what's in the way of moving, and `fluids`, 1 for sources and 2 for any. |
| `get_near` | `entities`, the handles of what's in a box, and `boxes`, six doubles for each. | `box`, six doubles. |
| `get_structure` | The nearest structure's ID, `found`, and where it is, `at`, or nothing. | `pos`, `of`, a list of structure IDs, `radius`, how many of the squares it's placed in to look out to, 100 if left out, and `unexplored`, 1 for one no explorer map has led to yet. |
| `get_biome` | The nearest biome's ID, `found`, and where it is, `at`, or nothing. | `pos`, `of`, a list of biome IDs, `radius` in blocks, and the steps it looks in, `across` and `up`, 32 and 64 if left out. |
| `get_biome` with `natural` | What the world's own generator says, whatever its chunks have: `found`, the ID of the biome at a place for `biome` or a list of all it can make for `all`, or `climate`, the temperature, humidity, continentalness, erosion, depth and weirdness at a place in ten-thousandths. For `block` it's what a block is like without its chunk being loaded: its biome as `found`, where the cell of four blocks starts whose biome that is as `at`, its `temperature` and `downfall`, and the `light` of the sky. | `natural`, one of `biome`, `all`, `climate` and `block`, `pos` for a place, and for `block` also `of`, a list of one biome ID, to have the climate in that biome. |
| `get_poi` | The types of the points of interest around, `found`, and where each is, `at`. | `pos`, `of`, a list of type IDs, `radius` in blocks, at most 4096, and `taken`, 0 for those with room left and 1 for those somebody holds. |
| `get_attributes` | `attributes`, the attributes that entities of a type start with, each with its base. | `of`, the type's ID. |
| `get_burn` | How many `ticks` an item burns as a fuel, 0 for one that doesn't. A blast furnace or a smoker uses it up faster. | `item`, the item stack. |
| `get_left` | What an entity was as it went out of the world: what it saved as `data`, its `box`, how high its `eyes` are and for how many `ticks` it was there. Nothing for one that is not kept: the server keeps the last few thousand that a plugin asked about, and only while a plugin that follows Paper runs. | `entity`, the handle it had. |
| `get_synced_type` | `values`, what clients have of a mob of a type as it's made, as `get_synced` has them. | `of`, the type's ID. |
| `get_path_type` | What a place is to a mob that walks, `type`: Minecraft's name for it in small letters, such as `walkable`. | `pos`. |
| `get_saved` | A player's saved `data`, a statistic's `count`, or when they first came, left the time before, last logged in and were last seen. They needn't be online. With `stored` 1 `data` is what's in the file of one who's online too, with any save still on its way, and not what they have now. | `uuid`, and `kind` and `value`, or `times`. |
| `get_player_entity` | A player's `entity`. Unlike `player_entity`, it answers for one who died and hasn't respawned yet, whose attributes and data can still be read. | `player`. |

### States

The act `state` changes these words and the look `get_state` reads them. They aren't saved, but for `aware`, `burns_in_day`, `goes_in_peaceful`, `most_air`, `freeze_locked`, `friction`, `ticks_itself`, `stays_invisible`: once one of them was changed, the entity is saved with it, under the name Paper has for it, such as `Bukkit.Aware`. A word the entity doesn't have is ignored, and the look leaves it out. A player who respawns keeps `most_air`, `freeze_locked`, `collides`, `most_no_damage_ticks`, `affects_spawning`, `flying_fall_damage`, `stays_invisible`.

Yes or no is 1 or 0. Another entity is its handle in the act, or 0 for none, and its UUID in the look, which leaves the word out where there's none.

| For | Words |
| --- | --- |
| Players | `ticks`, how long they've been here. `exp_ticks`, how long until they can pick up experience again. `affects_spawning`, 0 to have nothing spawn for them. `flying_fall_damage`, 1 to have falls hurt them even if they may fly, -1 until a plugin sets it. `floating_ticks`, how long they've hung in the air, for which they're disconnected. `full_regen_every`, how many ticks pass between what heals somebody full of food, usually 10, `regen_every`, the same for one who isn't quite full, usually 80, and `starve_every`, how many until hunger hurts them again, usually 80. `hurt_yaw`, which way their last hit came from, in degrees off where they faced. Only to look at: `view_chunks`, what `view_distance` set, and `simulation_chunks`, what `simulation_distance` set. `sent_chunks`, also only to look at, is the chunks their client has, each as `z << 32 \| (x & 0xffffffff)`. |
| Players, mobs, armor stands | `most_air`, how many ticks it can hold its breath. `collides`, 0 so that others don't push it and projectiles fly through it. `most_no_damage_ticks`, what `no_damage_ticks` starts at after a blow, usually 20. `pose_locked` and `freeze_locked`, 1 to keep its pose, or how frozen it is, as it is. `stays_invisible`, 1 to keep it invisible whatever its effects and game mode say, once `invisible` made it so. Only to change: `stance`, the number of its pose. `exempt`, a list of UUIDs for whom `collides` is the other way around. Only to look at: `slots`, which slots of equipment it can use right now, added up: main hand 1, off hand 2, feet 4, legs 8, chest 16, head 32, body 64, saddle 128. |
| All but players | `ticks`, how long it has lived. `saved`, 0 to keep it out of the world's save. `no_physics`, 1 to let it through blocks. `incendiary`, whether its explosion leaves fire, left out until a plugin sets it. `blast_power`, how strong the explosion of a fireball or a wither skull is, left out until a plugin sets it. `shot_from`, the dispenser it came out of, an int array of three. `size`, how wide and how high it is, two floats, which holds until something of it that decides its size changes; an empty list goes back to its usual size. Only to look at: `controller`, who steers it, `can_be_shot`, whether a projectile can hit it, and `lets_through`, whether a fireball goes through it all the same. `ticks_itself`, 0 so that the server doesn't tick it: it stays as it is until a plugin changes it. `step_height`, how high it steps up, which what lives has from its attribute instead. `friction`, 0 so that neither the air nor the ground slows it, 1 so that they always do, -1 as its kind has it. An item keeps how fast it goes across only, and a minecart doesn't go by it. `needs_sync`, 1 to have clients told in this tick how it moves. Only to look at: `was_at`, where it was as its last tick began, three doubles, and `collided`, what it ran into then, added up: 1 for a wall, 2 for something above or below it, 4 for the ground. Also only to look at: `depths`, how deep it is in water and in lava, two doubles, and `was_in_snow`, whether it was in powder snow in the tick before. |
| Mobs | Only to look at: `seats`, where those riding it are held before it turns, a list of three doubles for each. `moves_to`, where it goes in a straight line and how fast, four doubles, or an empty list to stop. `operation`, 0 while it waits, 1 on its way there, 2 while it strafes and 3 while it jumps up a block. `behaviors`, whether its brain has anything to do, 0 to take all of it out. Only to change: `behaving`, 0 to end what its brain is at, to begin again when it next thinks, `path_next`, which node of the path it's on it goes to next, `strafes`, how far forwards and sideways it steps, two floats, and `jumps`, 1 to have it jump. Only to look at: `moves` and `looks`, whether it's on its way in a straight line and looking somewhere, and `looks_to`, where. |
| Mobs, armor stands | `arrow_ticks` and `stinger_ticks`, how long until the next one falls out. `body_yaw` and `head_yaw`, where its body and its head face. `uses_portals`, 0 to keep it out of portals. `riptiding`, whether it spins as riptide has somebody do, a player's too. `forwards`, `sideways` and `upwards`, how it steers, and `speed`, how fast it goes that way. `travels`, 0 so that it steers but doesn't move by itself, for a plugin that moves it with `travel`. `hurt_ticks`, how long it still looks hurt. `steps_heard`, 0 to silence its steps. Only to change: `step_sound`, a sound for its steps. Only to look at: `steps`, how many silent ones it has taken. `fire_immune` and `fall_immune`, whether fire and falls do nothing to it. `jumps_itself`, 0 so that it doesn't leave the ground when it would jump, for a plugin that has it `jump`, with `jumps_tried`, only to look at, for how often it would have. `eyes_in_water` and `dismounts_underwater`, whether its eyes count as under water and whether its riders have to get off there: 1, 0, or -1 for what's usual. Only to change: `shown_as`, the type players who come to see it from then on take it for, or empty text for its own. One that's spawned with `CalciteShownAs` in its data has it from the start. Only to look at: `swims_from`, how deep a fluid has to be for it to swim rather than walk, a double, and for mobs `head_turn`, how far the head turns from the body, in degrees. |
| Mobs | `aware`, 0 so that it does nothing by itself, though it still falls and is pushed. `turns_body`, `moves_itself` and `looks_itself`, 0 to leave how its body turns, how it moves and where it looks to the plugin, which does it with `run`. `aggressive`, whether it looks ready to attack. `idle_ticks`, how long it has had no player near, after which it can despawn. `burns_in_day`, whether daylight burns it. `raid_ticks_outside`, how long it has been away from its raid. Only to look at: `stays_in_peaceful`, and `sunlight`, how likely the sun is to burn it in a tick, were it one that burns. `eye_light`, also only to look at, how bright it is where its eyes are, from 0 to 1, which is always 1 for a few kinds. `floats`, `opens_doors` and `passes_doors`, whether its paths go through water, shut doors and open ones. `path_reach`, how far its paths are looked for at least, in blocks, where that's more than its follow range. `goes_in_peaceful`, whether it leaves the world in peaceful, -1 for as its type does. Only to change: `ambient_sound`, `hurt_sound` and `death_sound`, the IDs of sounds in place of its own, or an empty text for none. `synced`, a list of values as `get_synced` has them, for those of its kind's own from 8 up but its health, though not one that names something else, such as a variant or an item. |
| Horses and the like | `rearing`. `most_temper`, how high its temper goes, 100 or 30 for a llama. |
| Llamas | `caravan_head` and `caravan_tail`, whom it follows and who follows it. |
| Pigs, striders | `boost_ticks`, how long its burst of speed lasts, and `boosted_ticks`, how much of it is over. A strider has `shivering` too. |
| Wolves | `interested`, whether it tilts its head. Only to look at: `wet`. |
| Foxes | `interested`, `pouncing`, `faceplanted` and `defending`. |
| Cats | `lying` and `head_up`. |
| Camels, camel husks | `sitting`, 1 to sit down and 0 to stand up, at once. |
| Wolves, cats, parrots, nautiluses | `tame`, whoever owns it. Without an owner it isn't saved. |
| Pandas | `sitting`, `on_back`, `rolling` and `sneezing`. `unhappy`, `sneeze` and `eating`, in ticks. Only to look at: `thunder`, whether it's afraid of a storm. |
| Villagers, wandering traders | `unhappy`, how many ticks it shakes its head. |
| Allays | `dancing` and `can_duplicate`. `keeps_dancing`, 1 to dance on without a jukebox. `jukebox`, where the one it dances to is, an int array of three. |
| Mobs that can be shorn | Only to look at: `shearable`, whether there's something to shear off right now. |
| Slimes, magma cubes, sulfur cubes | `wanders`, 0 to keep it where it is while it's after nobody. |
| Wandering traders | `drinks_potions` and `drinks_milk`, 0 to keep it from drinking them. |
| Armadillos | `pose`: 0 idle, 1 rolling up, 2 scared, 3 unrolling. |
| Sniffers | `pose`: 0 idle, 1 happy, 2 scenting, 3 sniffing, 4 searching, 5 digging, 6 rising. |
| Copper golems | `pose`: 0 idle, 1 taking an item, 2 finding none, 3 leaving an item, 4 leaving none. |
| Axolotls | `playing_dead`. |
| Bats | `flies_to`, an int array of three. |
| Bees | `rolling`, and `sting_ticks`, how long ago it stung. `keeps_rolling`, 1 or 0 to have it roll or not, -1 to leave it to the bee. |
| Sulfur cubes | Only to look at: `can_explode`, whether it holds something that explodes and isn't lit yet. |
| Phantoms | Only to look at: `came_for`, the UUID of the player it came for by itself. |
| Cod, salmon, tropical fish | Only to look at: `school_size` and `school_most`, how many are in its school and can be, and `school_leader`, whom it swims after. |
| Camels | `dashing`. |
| Dolphins | `treasure`, an int array of three. |
| Frogs | `tongue_target`, whom its tongue is after. |
| Parrots | Only to look at: `ride_ticks`, how long it has been off a shoulder. |
| Polar bears | `standing`. |
| Turtles | `laying`. Only to look at: `going_home`. |
| Creakings | `active`. |
| Creepers | `swell`, how far it is from exploding: 0 not at all, 30 there. `igniter`, the UUID of who lit it, as it's saved. |
| Endermen | `screaming` and `stared_at`. |
| Ghasts, vexes | `charging`. |
| Guardians | `moving`, and `beam_target`, whom its beam is on. `beam_ticks`, how far its beam is from hurting, from -10 to 80, or 60 for an elder guardian. |
| Piglins | `charging_crossbow` and `dancing`. `barter_items` and `loved_items`, lists of item IDs it barters for and is after besides the game's own, which are saved with it. Only to change: `dance_ticks`, how long it dances from now on. |
| Zombies | `drowning`, whether it shakes as it turns into a drowned. |
| Raiders | `celebrating`. |
| Evokers, illusioners | `spell`: 0 none, 1 vexes, 2 fangs, 3 wololo, 4 vanishing, 5 blindness. An evoker has `wololo` too, the sheep it means to turn red. |
| Witches | `drinking`, and `using_ticks`, how long until its potion is empty. |
| Withers | `head_0`, `head_1` and `head_2`, whom each head is after, the middle one first. `boss_bar`, a compound with its boss bar, as a world's `raids` have one, `add` and `remove` too. Only to look at: `head_turns`, which way the two side heads face and then how far down, four floats. |
| Ender dragons | `podium`, the block it circles and lands on, an int array of three, 0, 0, 0 unless a plugin changed it. Only to look at: `parts`, a list with the `id`, `uuid`, `pos`, `width` and `height` of each part of its body, and `gone`. |
| Armor stands | `moves`, 0 to keep it where it is. `ticks_itself`, 0 so that nothing happens to it. |
| Items | `mob_pickup`, 0 to keep mobs from picking it up. |
| Falling blocks | `expires`, 0 to let it fall for as long as it takes. |
| Block, item and text displays | `start_interpolation`, the ticks until it starts to move, which are never saved. Only to look at: change it with `start_interpolation` in its data. |
| Minecarts | `damage`, how far it is from breaking. `max_speed`, in blocks a tick. `slows_empty`, whether it slows down with nobody in it. `in_air` and `derailed`, three doubles its speed is multiplied by each tick in the air and off its rails. |
| Boats | Only to look at: `status`: 0 on water, 1 under it, 2 under flowing water, 3 on land, 4 in the air. |
| Fishing hooks | `hooked`, whom it has caught. `wait_ticks`, how long until a fish comes, and `bite_ticks`, until it bites. `least_wait`, `most_wait`, `least_bite` and `most_bite`, what those are drawn from. `least_angle` and `most_angle`, where the fish comes from. `lures`, `sky` and `rain`, 0 to leave out what Lure, a covered sky and rain do to the wait. Only to look at: `hook_state`, 0 flying, 1 hooked, 2 bobbing, and `bites` and `open_water`, and `angler`, the UUID of who cast it. `most_distance`, how many blocks from whoever cast it it may be, usually 32. |
| Firework rockets | `attached`, whom it pulls along. |
| Lightning | `visual_only`, `flashes`, how many are left, `bolt_ticks`, how long this one lasts, and `cause`, the player who called it down. |
| Eyes of ender | `eye_ticks`, how long it has flown. `drops_item`, whether it falls as an item. `target_at`, three doubles, where it flies. |
| Tridents | `loyalty` and `glint`. |

## Mob orders

A plugin can tell a mob what to do without replacing its AI. `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` and `mob_attack` work on any mob in the region from events, tasks and commands, with the `providers` capability on hosts from 1.45 on. This plugin sends iron golems after a player who attacks another:

```calx
import calcite.{AbiError, BlockBox, Entity, RegionCtx, RegistryEntry, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "golemguard", name: "Golem guard", version: "0.1.0", api: "1.45")
pub struct GolemGuard {
    attacked: Attacked
}

const PLAYER: u32 = 128

// Iron golems within 16 blocks go after a player who hits another player. Ones a player built don't.
@on("player_attack_entity")
pub fn attacked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let hit = e.get<i64>("entity") else return
    let victim = try ctx.entity_snapshot(Entity { raw: u64.wrap(hit) })
    if victim.flags & PLAYER == 0 { return }
    let world = World { raw: (try ctx.player_location(player)).world }
    let (x, y, z) = (i32.saturate(victim.x), i32.saturate(victim.y), i32.saturate(victim.z))
    let box = BlockBox { min_x: x - 16, min_y: y - 16, min_z: z - 16, max_x: x + 16, max_y: y + 16, max_z: z + 16 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & PLAYER != 0 or try ctx.id_name(RegistryEntry { raw: near.kind }) != "minecraft:iron_golem" { continue }
        try ctx.mob_set_target(Entity { raw: near.entity }, some(try ctx.player_entity(player)))
    }
}
```

The mob follows an order once, the next time it thinks. Its own goals or Brain keep running and can change its path or target after that, so give an order again to hold a mob to it. The last order of each kind counts. If a [`"mob_ai"` provider](providers.md#mob-ai) replaces or wraps the type, what its `act` orders comes before an order of the same kind given here.

An order is dropped if the mob doesn't think in its next turn, as with `NoAI`, or if its chunk doesn't tick entities. It waits while `/tick freeze` is on. What isn't a mob returns `unsupported`, as do an ender dragon and a mannequin. A mob in another region returns `out_of_region`. Which targets a mob takes and what `mob_attack` can hit is the same as in [mob AI](providers.md#mob-ai).

## Mob equipment

`WornEquipment.read` reads a living entity other than a player, including an armor stand or mannequin. Use `live` on a live instance. Items are separate copies. `ItemEquipment.read` includes edits to the stack. Use `ItemEquipment.defaults(ctx, id)` for a new item. `preferred_slot()` falls back to the main hand. The example counts matching modifiers, including hidden ones. The count is not an armor value. The list also shows modifiers that will not take effect: a later one with the same attribute and ID replaces an earlier one, and a broken item applies none.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{ItemEquipment, Slot, WornEquipment}

pub fn boot_modifiers(ctx: RegionCtx, entity: Entity) -> usize ! AbiError {
    let gear = try WornEquipment.read(ctx, entity)
    let boots = try gear.item(ctx, Slot.Feet) else return 0
    let stats = try ItemEquipment.read(ctx, boots)
    return stats.for_attribute("minecraft:armor", some(Slot.Feet)).len()
}
```

Use `ModifierEdits` to change several modifiers on a detached `ItemEdit`. This example removes an old armor bonus if present and adds one armor point in the feet slot. It fails if `trail:boots` already exists for `armor`. Write the item back separately to change an inventory.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.equipment.{EquipmentModifier, ModifierDisplay, ModifierEdits}
import calcite.items.{ItemEdit, Modifier}

pub fn upgrade_boot_bonus(ctx: RegionCtx, item: mut ItemEdit) -> bool ! AbiError {
    let bonus = Modifier { attribute: "armor", id: "trail:boots", amount: 1.0, slot: "feet" }
    let edits = ModifierEdits {
        remove: [(String("armor"), String("trail:old_boots"))],
        insert: [EquipmentModifier { modifier: bonus, display: ModifierDisplay.Default }],
    }
    return try edits.apply(ctx, mut item)
}
```

Each pair of attribute and modifier ID identifies one entry. Bare names and names starting with `:` use `minecraft`. An ID can appear on different attributes. `insert` appends new entries in order. `update` requires an existing pair and changes the amount, operation and slot in place, keeping the display. `ItemEdit.modifier` still adds or updates one entry.

`remove` takes pairs. `remove_slots` removes each whole original entry that applies to a selected slot. `any` covers all slots, `hand` both hands and `armor` includes the body and excludes the saddle. Other entries keep their order. Targeted edits reject duplicate pairs, updates to entries removed by slot and unknown fields in a pending entry or its display. Use `replace` alone to supply an ordered list, resolve duplicates or clear all modifiers with `some([])`. Display options are `Default`, `Hidden` and `Override(Tag)` for custom text with optional styling.

`apply` validates the entire edited item first. An error leaves the original edit intact. It returns true only if the effective list changes. Empty edits, removals that match nothing and equivalent lists return false without overriding inherited values or replacing a pending patch.

`MobEquipment.read(ctx, mob)` takes a snapshot of a mob's saved equipment and base drop chances. Use a `RegionCtx` or a `ServerCtx` with `whole_world`. The entity data must fit in 1 MiB. Players, armor stands and mannequins have no such rolls. `occupied()` lists occupied slots in game order, hands first, then feet to head, body armor and saddle. `item(ctx, slot)` returns a detached item or `none`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{MobEquipment, Slot}

pub fn keep_sword(ctx: RegionCtx, mob: Entity) ! AbiError {
    var gear = try MobEquipment.read(ctx, mob)
    let hand = try gear.item(ctx, Slot.MainHand) else return
    if hand.item_id() != "minecraft:iron_sword" { return }
    try gear.set_drop_chance(Slot.MainHand, 2.0f32)
    try gear.apply(ctx)
}
```

A base chance of `0` skips the normal equipment roll. Up to and including `1`, a player must get credit for the kill and the item can take damage. A value above `1` removes the player requirement and preserves existing damage. Enchantments, vanishing and the mob's own loot rules can still affect what drops. This chance also decides whether a mob drops its old item when it picks up a better one. At `0` the old item is destroyed.

Use finite, nonnegative chances. `set_drop_chance(slot)` restores the default of `0.085`. The last edit to a slot wins. `apply(ctx)` queues a single `world_write` merge of just the edited chances. Read again in a later callback to see the result. A live instance uses `MobEquipment.live(ctx, mob)` and `apply_live(ctx)` for an immediate change.

Both calls reread the mob. If the item, count or components in any edited slot have changed, the entire edit fails with `STATUS_CONFLICT`. In a region the equipment can still change between this check and the queued merge.

`EquipmentEdit.live(ctx, entity)` records the world, UUID, type and saved equipment of a living entity other than a player. Here a guard gets a helmet and a sword in one edit.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.equipment.{EquipmentEdit, Slot}
import calcite.items.{new_item}

pub fn equip_guard(ctx: LiveCtx, guard: Entity) -> bool ! AbiError {
    var gear = try EquipmentEdit.live(ctx, guard)
    gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    gear.set(Slot.MainHand, some(try new_item("minecraft:iron_sword")))
    return try gear.apply(ctx, true)
}
```

Use `set` for any of the eight slots. Pass `none` to empty one. `replace_armor` takes an `ArmorContents` and replaces the four slots from feet to head. `clear_armor()` empties those four and `clear()` empties all eight.

`apply` (`live_equipment_apply`) checks that the world, UUID and type still match. It compares saved items only in the slots you touched. A conflict or an unsupported stack is an error. It writes all changes immediately or leaves every slot as it was. You get `true` if anything changed and `false` if everything already matched.

`quiet` defaults to `false`. Passing `true` suppresses only the equip sounds this edit would add. The usual command rules decide what fits each slot. The mob may leave an item unused. Drop chances stay the same.

## Armor stands

`ArmorStand.read(ctx, stand)` gives the six rotations, including the nonzero defaults for arms and legs, and the flags `small`, `arms`, `base_plate`, `visible` and `marker`. Use a `RegionCtx` or a `ServerCtx` with `whole_world`. Changes need `world_write`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.armor_stands.{StandEdit, StandLock, StandRotation}
import calcite.equipment.{Slot}

pub fn raise_arm(ctx: RegionCtx, stand: Entity) ! AbiError {
    var edit = StandEdit { arms: some(true), right_arm: some(StandRotation { x: -75.0 }) }
    try edit.set_lock(Slot.MainHand, StandLock.RemoveOrReplace, true)
    try edit.apply(ctx, stand)
}
```

Give finite angles in degrees. Each part you set gets all three angles. Omitted axes default to zero. Other parts and equipment stay as they were. Use `edit.spawn(ctx, world, at)` for a new stand. Read or edit it in a later call. Full turns are dropped, so 405 reads back as 45.

`state.locked(slot, lock)` checks an explicit lock on a hand or armor slot. `Disabled` skips the slot when choosing where an item goes. `Add` prevents filling an empty slot and `RemoveOrReplace` protects an occupied one. Hidden arms and markers also affect player use. Commands can still change equipment. Dispensers check only `Disabled`, which doesn't keep an item in the main hand: use `RemoveOrReplace` for that. Pass `false` to `set_lock` to clear a lock. Group lock changes in one edit because they share one saved number. A second edit in the same callback starts from the old locks and undoes the first one's lock changes.

## Custom entity types

An entity type a plugin [registers](registries.md) is spawned by `entity_spawn`, and by `/summon` where it's `summonable`. Its entity has a position, a rotation, tags and the rest every entity has, at the type's size, which can be 0 by 0. It stays where it is unless the type has a [`physics` callback](registries.md#callbacks), which moves it each tick. Saved, it keeps every key the server doesn't read, such as the plugin's own.

A client that knows the custom type through its [remap](raw-packets.md#registry-remapping) receives that type. Other clients see the vanilla `template` in `add_entity`, or no entity if it is omitted. Without `modded_clients`, `width`, `height` and `eye_height` must equal the template's, or registration returns `bad_argument`. A custom `data` slot within the template's layout must use the same serializer at that index; slots beyond the template are not sent to vanilla clients. Saves keep the custom type ID.

### Mobs

A type whose definition has the key `mob` is a mob: one of vanilla's, with a type, stats and drops of its own. It walks, fights, breeds, takes effects and armor, and is saved as the mob it's made on is.

```calx
import calcite.attrs.{entity, plugin}

@plugin(id: "brutes", name: "Brutes", version: "0.1.0")
pub struct Brutes {
    brute: Brute
}

@entity("brutes:brute")
pub struct Brute {
    pub mob: String = #"{base:'minecraft:zombie',attributes:{'minecraft:max_health':100.0d,'minecraft:scale':1.5d},experience:40,name:'Brute'}"#
}
```

`/summon brutes:brute` makes one, and so does `entity_spawn`. `mob` came in API 1.48. An older server still loads the plugin, but ignores `mob` and makes a plain entity. If your plugin can't do with that, check as it loads that `ctx.abi_version()` is at least `0x10030`, which is 1.48.

| Key in `mob` | What it is |
| --- | --- |
| `base` | The mob it's made on: `minecraft:zombie`, `minecraft:skeleton`, `minecraft:spider`, `minecraft:cow`, `minecraft:pig`, or since API 1.51 `minecraft:sheep`, `minecraft:chicken`, `minecraft:wolf`, `minecraft:creeper`, `minecraft:enderman` or `minecraft:iron_golem`. Since API 1.55 also `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex`, `minecraft:squid`, `minecraft:glow_squid`, `minecraft:dolphin` and `minecraft:guardian`. |
| `attributes` | Base values by attribute (default the base's). A mob starts at its full health. `minecraft:scale` gives it another size, which vanilla clients draw. An attribute that neither the base nor a goal in `goals` gives it, or a value out of its range, is refused. |
| `experience` | What a player's kill gives, up to 1,000,000 (default the base's). |
| `name` | What it's called where a client has no translation for the type. |
| `goals` | What it does: `'base'` (default), `'none'` or a [list of goals](#goals-of-its-own). |
| `sounds` | What it sounds like: `ambient`, `hurt`, `death` and `step`, each a sound's ID or `'none'` (default the base's), and `ambient_interval`, how many ticks it's quiet at least after an ambient sound. An ID that isn't `minecraft:` is heard by players whose resource pack has it. Since API 1.51. |
| `spawns` | Where it [spawns by itself](#spawning-by-itself) (default nowhere). Since API 1.53. |

Beside `mob`, such a type takes `callbacks` (only `interact`), `category`, `summonable`, the base's own `width`, `height` and `eye_height`, and [`template` and `data`](#what-its-shown-as). Registering it with another key, in `mob` too, returns `bad_argument`.

- **What it's taken for:** its base. An iron golem attacks one made on a zombie, and a villager that one kills can turn into a zombie villager. It's in every entity type tag its base is in, and a data pack can add it to more.
- **Selectors and predicates** go by its own type: `@e[type=zombie]` doesn't find one made on a zombie.
- **Goals, paths and AI:** [`goal_add`, `goal_remove`, `goal_move`](providers.md#mob-goals), [`path_malus_set`](providers.md#path-costs) and claims on `"mob_ai"`, `"pathfinding"` and `"combat"` take its ID, but `"physics"` claims don't. The type has to be registered first, so list its part before theirs in your plugin. What's changed for the base doesn't change it.
- **When a player uses it,** it does what its base does, unless its [`interact` callback](registries.md#callbacks) handles the use. One click can call it for the main hand and then for the off hand, so check `hand`.
- **Drops** come from the loot table `<namespace>:entities/<path>` where the plugin's or the world's data pack has it, else from its base's.
- **It stays what it is.** Water, powder snow and lightning don't turn it into another mob, it calls no reinforcements and rides no other mob as it spawns. It breeds only with its own type.
- **Mob caps** count it in its `category` (default the base's). It spawns by itself only where [`spawns`](#spawning-by-itself) says so.
- **Clients** are shown its [`template`](#what-its-shown-as) (default the base), unless they know the type through their remap.

Calls and claims that take its ID, and its `interact` callback, came in API 1.49.

An attribute is saved with each mob, so a changed definition reaches only those made after it.

### Goals of its own

`goals` can list vanilla's goals. The mob then has those and none of its base's:

```calx
@entity("brutes:bull")
pub struct Bull {
    pub mob: String = #"{base:'minecraft:cow',goals:[
        {goal:'FloatGoal',priority:0},
        {goal:'MeleeAttackGoal',priority:1,speed:1.5d},
        {goal:'WaterAvoidingRandomStrollGoal',priority:5},
        {goal:'HurtByTargetGoal',priority:1},
        {goal:'NearestAttackableTargetGoal',priority:2}
    ]}"#
}
```

Each takes a `priority` from 0 to 1,000, lowest first, and these keys:

| Goal | Keys and their defaults |
| --- | --- |
| `FloatGoal`, `RandomLookAroundGoal` | None. Without `FloatGoal` the mob sinks. |
| `WaterAvoidingRandomStrollGoal` | `speed` 1; `chance` 0.001, how often it walks to any place instead of one on land |
| `LookAtPlayerGoal` | `distance` 8; `chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1; `follow_unseen` false. It gives the mob `minecraft:attack_damage`, 2 where the base has none. Not on a creeper, whose hits do nothing. |
| `AvoidEntityGoal` | `target` `minecraft:player`; `distance` 6; `speed` 1; `near_speed` 1.2, its speed within 7 blocks |
| `TemptGoal` | `items`, a tag of what vanilla's mobs follow or eat, such as `#minecraft:wolf_food` (default what the base eats, if it's an animal); `speed` 1.2. It gives the mob `minecraft:tempt_range`, 10 where the base has none. |
| `BreedGoal` | `speed` 1. Only on a cow, pig, sheep, chicken or wolf. |
| `FollowParentGoal` | `speed` 1.1. Only on a cow, pig, sheep, chicken or wolf. |
| `HurtByTargetGoal` | `alert` false, whether others of its kind join in |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`; `interval` 10; `must_see` true |

`target` is `minecraft:player` or one of vanilla's mobs, and never takes in the mob's own type. Speeds multiply its movement speed, by 3 at most. The goals run without a call to your plugin, and `goal_add`, `goal_remove` and `goal_move` work beside them, by the names here. `goals` came in API 1.50.

The limits: `distance` is 1 to 64, `interval` 0 to 1,200 ticks and `chance` 0 to 1, and a type lists at most 32 goals. A type that goes past one isn't registered: `bad_argument`.

A mob made on a vex, phantom, ghast, squid or glow squid moves only by its base's own goals, so its `goals` is `'base'` or `'none'`. One made on a dolphin or guardian can't list `FloatGoal`, `WaterAvoidingRandomStrollGoal` or `PanicGoal`, which are for mobs that walk.

### What it's shown as

A client that doesn't know the type is shown its `template`: the base, or another of vanilla's mobs that you name.

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

To the server it's still its base, with the base's size, so pick one that's about as big. The client sees its name, health, effects, fire, equipment and death, and that it's a baby where both can be one. It doesn't see what only the base has, such as a wolf's collar or a guardian's beam. An ender dragon can't be the `template`, nor can anything that isn't a mob.

`data` gives it values of its own, which only clients that know the type are sent. They're written as in the [example for a plain type](registries.md#callbacks), but their `index` goes on from the base's last:

| Base | First `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

The mob keeps them by name under `calcite:data` in its NBT. `entity_nbt_merge` with `{"calcite:data":{"brutes:mood":2}}` changes one. A value that's missing or doesn't fit its codec counts as the default. Codecs that need the server's registries, such as `item` and `text`, are refused.

`data` and a `template` other than the base came in API 1.55.

### Spawning by itself

`spawns` lists the biomes where the mob comes by itself, as vanilla's mobs do:

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| Key | What it is |
| --- | --- |
| `biomes` | A biome, a biome tag with `#` in front, or a list of them. One the world doesn't have is skipped. |
| `weight` | How often it's picked among the mobs of its `category` there, from 1 to 10,000. Vanilla's pig has 10 in the plains. |
| `min`, `max` | How many come in a pack, from 1 to 64 (default 1, and for `max` the same as `min`). Outside new chunks a pack stops at the most the base comes in, 4 for most. |

- **Light, ground and room** are its base's: one made on a zombie needs the dark, one made on a cow needs grass and light. Its `scale` isn't counted.
- **Its `category`** decides how often it's tried. A `monster` can come every tick, while a `creature` comes in new chunks and then every 400 ticks. Nothing in `misc`, an iron golem's, spawns by itself, so a type made on one needs another `category`. Where that's another than its base's, it also decides who stays: a `creature` is kept, and any other goes away when no player is near.
- **Structures** with mobs of their own, such as a Nether fortress, get only those.

A type lists at most 32 entries. One with a value that's out of range, or that isn't `summonable`, isn't registered: `bad_argument`. `spawns` came in API 1.53.

### Spawn eggs and spawners

Spawn eggs, spawners and trial spawners take the ID of your plugin's `summonable` types as they take a vanilla type's, from Calcite 1.2. One that isn't `summonable` doesn't come.

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **A mob** comes where its base would: one made on a zombie needs the dark at a spawner, and its egg does nothing in peaceful. Any other type only needs room for its size.
- **`MaxNearbyEntities`** counts entities of its own type, not of its base.
- **The middle mouse button** gives a creative player the base's egg with the mob's own ID.
- **Vanilla clients** are sent the base or the `template`, or `minecraft:marker` without one. An egg then has the type's ID in `custom_data` as `"calcite:entity"`, which is the server's, so don't set it.
- **Without your plugin,** a spawner keeps the type and waits, while an egg loses it and is a plain one from then on.

### While the plugin isn't loaded

If your plugin isn't loaded, for whatever reason, the saved entities of its types stay in the world's save. They aren't in the world: players don't see them, selectors don't find them and mob caps don't count them. They come back when the plugin does, with everything they had.

- **Riders:** what rides such an entity comes back on it. If the entity itself rode something else, it comes back beside it.
- **Changed types:** each entity becomes what your plugin registers under its ID by then. A mob keeps its saved health and attributes, and a plain entity keeps all its keys. Entities of an ID you no longer register stay in the save.

Reference: [entity](api/entity.md).
