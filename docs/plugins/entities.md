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

## Fishing casts

`Cast` in `calcite.fishing` is a snapshot of one cast of a fishing rod. It has the angler’s UUID, what the hook is doing, the entity on it, the ticks until a fish comes, bites or gets away, whether the water counts as open, the luck and Lure the rod had when it was cast, and what later waits are drawn from. A read tests no water, draws no random number and loads no chunk.

`Cast.read(ctx, hook)` works in a region or with `whole_world`. Use it on the `hook` of [`"fishing_hook_state"` and `"fishing_hook_progress"`](events.md#entities). In the first, the hook still has the state it’s leaving, with what it caught on it already. A live instance uses `Cast.live(ctx, hook)`, or `Cast.of(ctx, player)` for the player’s own cast. `of` gives `none` without a line out in their world.

A bobbing hook is on one countdown at a time. `timer` is `Wait` until a fish starts approaching, `Approach` until it bites, then `Bite` until it gets away, each with the ticks left. With `none`, the game draws the next wait on the hook’s next turn in water. A countdown stands still out of water. Rain can speed up a wait or an approach and a roof can slow it down, so go by the notices, not the clock.

Only a live instance can change a cast. This example cuts a longer wait to 100 ticks.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastTimer}

pub fn hurry(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let CastTimer.Wait(left) = cast.timer else return false
    if left <= 100 { return false }
    return try cast.retime(ctx, 100)
}
```

`retime` leaves that many ticks on the countdown and returns `true` only if that changed it. A wait takes any number from 1, an approach 1 to 80 and a bite no more than it has left. `restart` ends an approach or a bite and draws a new wait. Both act at once. The hook’s next turns do the rest, with the usual sounds, particles and notices. `restart` reports no missed bite. With Lure its draw can come out at zero or less, which leaves `timer` at `none` until the hook’s next turn in water.

Both compare the snapshot with the hook first. If another countdown runs by now or it has a different number of ticks left, they change nothing and give `conflict`. Read the cast again in each tick and after each change. The angler must be able to fish with that cast: alive, not a spectator, with a rod in either hand and within the length of the line. A cast that’s gone, replaced or left in another world gives `stale_handle`, a chunk that isn’t fully loaded `not_found`, and protection at the hook or the angler `conflict`. A busy hook gives `conflict` too. When the server ticks entities on several threads, every hook is busy during `LIVE_CALL_ENTITY_TICK`, so use `LIVE_CALL_TICK_END` there.

`CastEdit` chooses what a cast draws its later waits and approaches from. Apply it in the tick of the cast, and the first wait uses it too. In this example, every fish of a cast starts approaching after 40 to 80 ticks in water, whatever the rod and the weather.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastEdit}

pub fn steady(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let edit = CastEdit { wait: some((40, 80)), lure: some(false), rain: some(false), sky: some(false) }
    return try edit.apply(ctx, cast.hook)
}
```

| `CastEdit` | In `Cast` | The game’s own | What it chooses |
| --- | --- | --- | --- |
| `wait` | `wait_range` | 100 to 600 | The ticks until a fish starts approaching, before Lure. At least 1. |
| `approach` | `approach_range` | 20 to 80 | The ticks until it bites, from 1 to 80. |
| `angle` | `angle_range` | 0 to 360 | Where it starts, in degrees from -360 to 360. 0 is south of the hook and 90 is east. It wanders from there. |
| `lure` | `lure_counts` | `true` | Whether the rod’s Lure shortens waits. |
| `rain` | `rain_counts` | `true` | Whether rain speeds a fish up. |
| `sky` | `sky_counts` | `true` | Whether a roof slows it down. |

What you leave out stays as it is. `apply` checks the whole edit first and returns `true` only if it changed something. It needs an angler who can fish with the cast, as above, but works whatever the hook is doing. The countdown that’s running goes on, so call `restart` to draw from the new range at once. If Lure counts, the longest wait has to be more than `cast.lure`. Otherwise no fish would ever come, and `apply` gives `bad_argument`.

These settings hold for every fish of that cast and go along if the hook gets to another world. The next cast starts with the game’s own. A cast that nobody edits draws the same random numbers as without a plugin. No plugin can start an approach or a bite, choose how long a new bite lasts or put an entity on the hook, and `"projectile_launch"` can’t choose these settings.

`open_water` is what the loot table goes by. The game tests the water only while a fish approaches or bites, and one failed test holds until that fish is gone. The rest of the time it’s `true`, whatever the water is like. `attached` without `caught` means that the entity is in another region, or gone, which the hook notices on its next turn. Neither the countdowns nor the settings are saved.

| SDK | Function |
| --- | --- |
| `Cast.read` | `entity_fishing_hook` |
| `Cast.live` | `live_hook_state` |
| `retime` | `live_hook_timer_set` |
| `restart` | `live_hook_restart` |
| `CastEdit.apply` | `live_hook_edit` |

A live instance can also [pull on the line or reel it in](live-instance.md#entities).

## Calls

Every call that takes an entity can also fail with `stale_handle` for one that's gone and `bad_handle` for a handle that isn't an entity's. The calls that change something need `world_write`, and an entity a call spawns can be changed later in that same call.

| Call | Does | Fails with |
| --- | --- | --- |
| `entity_snapshot(entity)` | Reads the entity, as above. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Reads the current source and optional stack. | `out_of_region`, `bad_argument` for other types, `unsupported` or `wrong_phase` when the call lacks the view, `budget_exceeded` above 1 MiB. Returns `conflict` if another worker owns the entity. |
| `entity_fishing_hook(hook)` | Reads a fishing hook, as [`Cast.read`](#fishing-casts) does. | `bad_argument` for another entity. `out_of_region`. |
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

## Damage and recovery

Call `explain_hit` from an `entity_damage` handler to inspect one hit. The event's `amount` is measured before shields and armor. During the cooldown it can be just the damage above the previous hit's threshold.

```calx
import calcite.{AbiError, LOG_LEVEL_DEBUG, RegionCtx}
import calcite.hits.{HitDetails}
import calcite.kit.{Event}

pub fn explain_hit(ctx: RegionCtx, e: Event) ! AbiError {
    let amount = e.get<f32>("amount") else return
    let hit = try HitDetails.read(ctx)
    try ctx.log(LOG_LEVEL_DEBUG, "amount={amount} projectile={hit.projectile()} bypasses_armor={hit.bypasses_armor()}")
}
```

`HitDetails.read(ctx)` also works in `entity_death` and `player_death`. The visible `origin` can come from the direct entity. `explicit_origin()` returns only a point supplied with the hit. Both omit positions outside your region.

To queue a hit with `world_write`, use `HitRequest.queue(ctx, target, amount)` with a registered `damage_type`. An `attacker` requires a `direct` entity. Neither can be a player or an owned animal. The server applies the damage rules and the hit can still be cancelled.

Use `Recovery.read(ctx, entity)` in a region or server call, or `Recovery.live(ctx, entity)` in a live call. On a player, mob or armor stand, `last_hurt` is the threshold for another hit and can differ from health lost.

Changing a count alone keeps its timer. Clear both in a live call to remove embedded arrows and stingers immediately. This leaves `damage_cooldown` and `last_hurt` alone and returns true only if something changed.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.hits.{RecoveryEdit}

pub fn clear_marks(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let edit = RecoveryEdit {
        arrows: some(0), arrow_ticks: some(0),
        stingers: some(0), stinger_ticks: some(0),
    }
    return try edit.apply(ctx, entity)
}
```

| SDK | ABI |
|---|---|
| `HitDetails.read` | `event_damage_details` |
| `Recovery.read` | `entity_recovery` |
| `Recovery.live` | `live_entity_recovery` |
| `RecoveryEdit.apply` | `live_entity_recovery_edit` |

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

### Mob routes

`Route.find` gives the route a mob would take to a block, with its own size, path costs and limits. It moves nothing. `Route.current` gives the one the mob is on, and `follow` sends it along one. This function sends a mob to a gate only if it can get within 2 blocks of it over at most 24 blocks:

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx}
import calcite.routes.{Route}

pub fn send_to_gate(ctx: RegionCtx, mob: Entity, gate: BlockPos) -> bool ! AbiError {
    let route = try Route.find(ctx, mob, gate, reach: 2) else return false
    if not route.arrives or route.nodes.len() > 24 { return false }
    try route.follow(ctx, mob, speed: 1.25)
    return true
}
```

A search starts where the mob is. One that walks has to be on the ground, in a liquid or riding. The search reads only loaded chunks and visits at most `most_nodes` blocks, as the mob's own do. If the goal is out of reach, `arrives` is false and the route ends as near as the search got. You get `none` if there's no route, if the mob can't look for one now, or if the goal is outside the world border or in a chunk that isn't loaded. For a route to an entity, pass the block it stands in. Each search costs as much as one of the mob's own, so don't run one for every mob in every tick.

A route is a snapshot. Blocks change and the mob moves, so it looks for the route again as it sets off and goes only if that still ends at the same block. Otherwise it goes on as it was. An order gives no result, so read `Route.current` in a later tick to see whether the mob went. `follow` is an order of the same kind as `mob_navigate` and `mob_stop`.

`Route.start` searches and sends the mob off in one call, and returns whether it goes. The mob takes the route as the call returns, so the answer holds unless the same call also changes the world in its way. It's false if there's no route, if the goal is outside the world border or in a chunk that isn't loaded, or if the mob can't set off now, for example with `NoAI`. After that its own goals can change its path again, as after any order.

`RouteRules.read` gives how the mob gets about, its limits and what its routes may do. `RouteEdit` changes what they may do. With `floats`, routes cross the top of water instead of the bottom. With `opens_doors` they lead through closed wooden doors, and with `passes_doors` through open ones. This keeps a mob's routes away from every door:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.routes.{RouteEdit, RouteRules}

pub fn avoid_doors(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    let rules = try RouteRules.read(ctx, mob)
    if not rules.passes_doors { return false }
    try RouteEdit { passes_doors: some(false) }.apply(ctx, mob)
    return true
}
```

An edit applies as the call returns, to the next route the mob looks for. A route through a closed door doesn't open it. That takes AI that does, as a villager has, and a cow stops there. The settings last while the mob stays loaded and aren't saved. The game sets some itself, such as a vindicator's doors in a raid, and that replaces yours.

| Function | SDK | Works in |
| --- | --- | --- |
| `mob_route` | `Route.current` | `region` and `server` calls |
| `mob_find_route` | `Route.find` | `region` and `server` calls |
| `mob_navigation` | `RouteRules.read` | `region` and `server` calls |
| `mob_start_route` | `Route.start` | `region` calls, with `providers` |
| `mob_follow_route` | `Route.follow` | `region` calls, with `providers` |
| `mob_set_navigation` | `RouteEdit.apply` | `region` calls, with `providers` |

These came in API 1.177. What can't follow `mob_navigate` returns `unsupported`. So does `mob_find_route` if a plugin [finds the paths](providers.md#pathfinding) of the mob's type, and such a mob doesn't go along a route either. In a provider's calls, such as `mob_ai`, the reads and `mob_start_route` return `wrong_phase`. In an event from the middle of a mob's turn, such as damage it deals, they can return `conflict`. Then ask from a task in the next tick.

### Mob behavior

`Behavior.read` tells you whether a mob acts on its own, whether it goes in peaceful, whether it stands in daylight and how it turns its head. `BehaviorEdit` changes the first two. This parks a mob and keeps it there in peaceful:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.mob_behavior.{Behavior, BehaviorEdit, Peaceful}

pub fn park(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    if not (try Behavior.read(ctx, mob)).acts { return false }
    try BehaviorEdit { acts: some(false), peaceful: some(Peaceful.Stays) }.apply(ctx, mob)
    return true
}
```

A mob that doesn't act runs no goals, follows no orders and looks for no paths. It still moves when it's pushed, hit or falls, which a mob with `NoAI` doesn't, and it floats if its goals would. Both choices are saved with the mob and last until a plugin takes them back. `Peaceful.ByType` goes back to what its type does.

`in_daylight` is the game's test for setting undead alight: bright at the mob's eyes, under the sky, dry and out of powder snow. It leaves out the random chance of each tick and is true for any mob there, even one that never burns.

`mob_look` is `mob_look_at` at your own speed. `turn` is how many degrees the head turns each tick and `tilt` how many it goes up or down at most, both from 0 to 180. `head_turn` and `head_tilt` are what the mob uses by itself.

| Function | SDK | Works in |
| --- | --- | --- |
| `mob_behavior` | `Behavior.read` | `region` and `server` calls |
| `mob_set_behavior` | `BehaviorEdit.apply` | `region` calls, with `providers` |
| `mob_look` | `ctx.mob_look` | `region` calls, with `providers` |

These came in API 1.177 too. What isn't a mob returns `unsupported`, and so do an ender dragon and a mannequin. In a provider's calls `mob_behavior` returns `wrong_phase`.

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
