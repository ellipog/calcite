---
title: Providers
description: How a plugin takes over a game system, such as permission checks or terrain, for a target.
---

# Providers

A provider is a game system a plugin can take over: permission checks, terrain generation, mob AI and so on. A plugin claims one with an `@override` function. The server then calls that function for each operation the system does, with the operation's ID and its input as bytes, and uses the bytes it returns.

```calx
import calcite.{RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "ranks")
pub struct Ranks {
    check: Check
}

// Builders may use builders.* nodes and nobody may use /gamemode. Every other
// node keeps its default.
@override("permissions", replace: true)
pub fn check(_ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> {
    if op != 0 or input.len() < 8 { return [2] }
    let node = String.from_utf8(input[8..]) else return [2]
    if node.starts_with("builders.") { return [1] }
    if node == "minecraft.command.gamemode" { return [0] }
    return [2]
}
```

`@override("name", target:, replace:, priority:, ops:, stages:)` goes on `fn(ctx, op: u32, input: List<u8>) -> List<u8>`, which may also fail with `AbiError`. `op` is the operation's ID from the table below and `input` is the rest of its input. `target` is what the claim covers, such as `minecraft:overworld`, and defaults to `*`, everything. `replace: true` replaces the system. Without it the claim is a wrap, which runs before the system and hands each operation on with `provider_call_next`. `"permissions"` and `"auth"` take no wraps, and `"worldgen"` takes them only for the chunk stages named in `stages:`, as [World generation](worldgen.md) says. A wrap that isn't allowed fails, so the plugin doesn't load. `ops:` limits a `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"spawning"` or `"trades"` claim to some ops, as [Combat](#combat) says.

Claiming a provider needs the `providers` capability. With `require-trusted-plugins=true`, the operator has to trust the plugin or grant it:

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## Who wins

When several plugins claim the same system and target, the highest `priority` wins, then the plugin that loaded first. For `"permissions"`, `"worldgen"`, `"mob_ai"`, `"combat"` and `"block_rules"`, the operator can pick the winner in `plugins/overrides.toml`:

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

A pin for a dimension beats the `*` pin. A pin naming a plugin that has no claim is logged and ignored. There is one exception. If the `permissions` pin is valid and no plugin claims permissions, Calcite applies the same restrictions as for a disabled provider. If this happens at startup, Calcite logs a warning. Restart the server after correcting the pin. If another plugin claims permissions, priority still decides. Calcite checks the pin at startup and when a reloaded plugin takes, keeps or gives up that role.

A `"worldgen"` claim that already replaced part of a world's chunks goes on before one with a higher priority. If a pin picks another one there, the server doesn't start until the world's list of generators is cleared. See [World generation](worldgen.md).

## Calls

| Call | Returns | Fails with |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | The claim. `@override` makes it for you, while the plugin loads. | `missing_capability` without `providers`. `unsupported` for a provider the host doesn't route, `"worldgen"` without the `worldgen` feature, `"feature"` without the `feature_types` feature, a `"feature"` claim on one of vanilla's types, a `"mob_ai"` claim on `*` or on a type without a goal selector or Brain, a `"pathfinding"` or `"physics"` claim on `*` or on a type that isn't a mob, a `"combat"` claim on a target other than `*`, `minecraft:player` or a mob type, a `"block_rules"` claim on `*`, a `"loot"` target that is `*` or a table the server never asks about, or a `"spawning"`, `"fluid_rules"`, `"recipes"` or `"trades"` claim on a target its section doesn't name. `denied` for `"auth"` without the `auth` capability, or for `local:identity` from a plugin the operator hasn't set up for it. `bad_argument` for a `"permissions"`, `"auth"`, `"worldgen"` or `"feature"` wrap, a `"feature"` target that isn't a namespaced ID, a `"permissions"` target other than everything, an `"auth"` target other than everything or `local:identity`, a `"worldgen"` or `"combat"` target that isn't `*` or a namespaced ID, or a `"mob_ai"`, `"pathfinding"`, `"physics"`, `"block_rules"`, `"loot"` or `"recipes"` target that isn't a namespaced ID. `conflict` for a second claim on the same target, or for `"auth"` when a plugin already has it. `wrong_phase` after load. |
| `worldgen_claim(target, mode, priority, stages)` | The claim. Wraps or replaces the worldgen stages in the mask `stages`. `stages:` on `@override` makes it for you. | See [World generation](worldgen.md#when-it-runs). |
| `provider_call_next(provider, input)` | The next layer's output for the current operation, run with `input`. `provider` is the claim the call came for. See [Wraps](#wraps). | `wrong_phase` outside the claim's own calls, in a `"mob_ai"` `goal` call, or for a second call in one op. In `"mob_ai"` and `"block_rules"` ops, `provider_call_next` and `provider_call_vanilla` each run once. In the other providers' ops only one of the two runs, once. `stale_handle` in a call for any claim but its own, or for a next layer whose plugin was disabled. `unsupported` for a `"permissions"`, `"auth"` or storage claim. `bad_layout` for an input that isn't a whole input of the op. `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` and `"worldgen"` take only the op's own input, unchanged. `denied` past the depth limit. `budget_exceeded` or `service_failed` as [Wraps](#wraps) says, and the next layer's own error. |
| `provider_call_vanilla(provider, input)` | Vanilla's output for the current operation, skipping the rest of the chain. | As `provider_call_next`, without the errors of a next layer. |
| `provider_claim_ops(provider, ops)` | Nothing. Limits a `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` or `"worldgen"` claim to the ops `ops` names, `1 << op` for each, as [Combat](#combat) says. `ops:` on `@override` makes the call for you, except for `"worldgen"`, where you call it yourself. | `unsupported` for another provider's claim. `bad_handle` for a handle that isn't a claim. `bad_argument` for 0 or a bit for an op the provider doesn't have. `stale_handle` for another plugin's claim. `wrong_phase` after load. |
| `permission_invalidate()` | Nothing. Every cached permission answer expires and online players get fresh command trees. Call it after a player's ranks change. | `denied` unless this plugin is the permissions provider in use, or when called during a permission check. |
| `goal_remove(target, selector, goal, priority)` | Nothing. Takes a goal out of a mob type's goals, as [Mob goals](#mob-goals) says. | `missing_capability` without `providers`. `not_found` for a name no vanilla goal has. `unsupported` for a type that isn't a goal-driven mob, such as a villager. `bad_argument` for a selector other than 0 or 1, `*` or a target that isn't a namespaced ID, or a priority under -1. `conflict` for a goal an earlier edit covers. `wrong_phase` after load. |
| `goal_move(target, selector, goal, priority, to)` | Nothing. Gives the goal the priority `to`. | As `goal_remove`, and `bad_argument` for a `to` under 0. |
| `goal_add(target, selector, priority, flags, every_tick)` | The goal's handle, the target of its `goal` calls. `@goal` makes it for you, while the plugin loads. | As `goal_remove` without `not_found`, and `bad_argument` for a priority under 0 or flags other than 1, 2, 4 and 8 added together. |
| `path_malus_set(target, path_type, malus)` | Nothing. Sets a mob type's malus for a path type, as [Path costs](#path-costs) says. | `missing_capability` without `providers`. `unsupported` for a type that isn't a mob. `bad_argument` for `*` or a target that isn't a namespaced ID, a path type that isn't one, or a malus that isn't finite or is under -1. `conflict` for a malus an earlier edit set. `wrong_phase` after load. |
| `path_block_type_set(state, path_type)` | Nothing. Gives a block state a path type. | `missing_capability` without `providers`. `bad_argument` for a state no block has, or a path type a block can't have of itself. `conflict` for a state an earlier edit typed. `wrong_phase` after load. |

## Authentication

One plugin with `providers` and `auth` may claim `auth` in replace mode. An empty target or `*` handles direct offline logins only. Use `local:identity` for a bridge that authenticates players on the same machine.

To opt in, add the plugin ID to `trusted-plugins` and set `local-identity-provider` to that ID in `calcite.properties`. An empty setting disables the bridge. Keep `velocity-forwarding=false` in `calcite.properties`. Set `online-mode=true` in `server.properties`. Leave `server-ip` empty or set it to `127.0.0.1` or `0.0.0.0`. Calcite must open the listener directly, without a proxy, gate or handoff. When the provider is active and the port is known, `server_started` includes the Java TCP port in `game_port`.

Calcite routes a login to the bridge only if the name starts with a period (`.`), the peer is `127.0.0.1` or its IPv4-mapped address, and the source port is nonzero. Ordinary Java logins still use Mojang authentication. For a local login, `login` adds `bridge=1`, `bridge_id` and `peer_port`. Check the one-use `bridge_id`, name and source port against a session the bridge authenticated. A loopback address alone proves no identity.

Call [`auth_complete`](api/net.md#auth_complete) with `connection` before returning, or return 1 and use `token` in a later global callback. To approve, supply an unnamed NBT compound with `name`, `uuid` (four ints) and a `properties` list. A local profile must keep the exact login name and have a UUID with zero high 64 bits and nonzero low 64 bits. A refusal sends the supplied `reason`. A missing decision, a fault or a timeout denies either kind of login. Local logins also fail if the provider is unavailable. Bans, the whitelist, capacity and duplicate checks still apply.

`plugin-auth-timeout-ticks` in `calcite.properties` defaults to 100 ticks (five seconds at 20 TPS). Deferring never extends the normal login timeout.

If the whitelist blocks a verified local login, Calcite can suggest `/whitelist add .Guest#0123456789abcdef` in the console and to players allowed to add names. Click to fill in the command, check the name, then send it. The usual permissions and `command_preprocess` still apply. Ask the player to reconnect after approval.

Requests require `.` followed by 1–15 ASCII letters, digits, underscores or hyphens. Up to 64 requests stay in memory for five minutes each. The suffix identifies one request. `/whitelist add .Guest` also accepts a unique current request or a connected, verified guest. A cached name alone is insufficient. `/whitelist remove .Guest` matches one full listed name, ignoring case and treating punctuation literally. Ambiguous matches fail.

Only an authenticated local bridge without a Java chat session can send nonblank literal UTF-8 text on `calcite:local_chat_v1` (1–256 UTF-16 code units). It cannot supply a command, sender or signature. The usual chat refusal, filtering, `player_chat` and spam checks apply. Translated chat carries the `[Bridge]` label by default (set `local-identity-chat-tag=false` in `calcite.properties` to hide it) and has no Java player signature.

## Permission checks

A `"permissions"` provider answers every `permission_check`, from plugins and from vanilla's commands. Op 0, `check`, gets the player's handle as a little-endian `u64` and then the node in UTF-8. It returns one byte: 1 granted, 0 denied, 2 no opinion, so the node's default applies.

During a check the provider may read only the player being checked: `player_location` and `player_game_mode` answer for that player, and other players' handles are `stale_handle`. A check result is cached in the region for the rest of the tick. A provider that has used 90% of its tick budget, or whose check fails, refuses the node instead of leaving it to its default. If the provider is disabled or a valid pin has no claimant, only level 4 operators keep otherwise open nodes until the server restarts or another plugin takes over. With `plugin-permission-fallback=true` in `calcite.properties`, each node’s default applies instead. A node with the default `nobody` stays closed to everyone.

## Mob AI

A `"mob_ai"` provider replaces the AI of one mob type, or wraps it as [Wraps](#wraps) says. The target is the type's ID, such as `minecraft:zombie`. For a goal-driven mob that AI is its goals, and for a Brain mob, such as a villager or a piglin, its Brain tick. Where this page says a mob's goals run, a Brain mob's Brain does. Vanilla still moves the mob, steers its vehicle and runs a goal-driven mob's sensing. The ender dragon can't be claimed.

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "homing")
pub struct Homing {
    zombies: Zombies
}

// Zombies walk to the middle of the world and wait there, looking at it.
@override("mob_ai", target: "minecraft:zombie", replace: true)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    if op != 1 or input.len() < ENTITY_SNAPSHOT_SIZE { return [] }
    let me = EntitySnapshot.read(input, 0)
    let mob = Entity { raw: me.entity }
    let dx = me.x - 0.5
    let dz = me.z - 0.5
    if dx * dx + dz * dz < 4.0 {
        try ctx.mob_stop(mob)
    } else {
        try ctx.mob_navigate(mob, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    try ctx.mob_look_at(mob, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    return []
}
```

Each tick the provider gets two calls for every mob it claims:

- `sense`, op 0, before any entity moves, with the mob's `EntitySnapshot`. It only reads: the mobs it sees are as they were when the tick's `sense` calls began, and functions that change something return `wrong_phase`. What it returns, up to 4 KiB, is handed to `act`. On Wasmtime, or built from source in the sandbox, `sense` may run on a worker in an instance or heap of its own made with the load's registrations, not in the plugin's live memory, so anything `act` needs from it must be in what it returns, and its randomness must come from `random_u64`, not the language's own.
- `act`, op 1, at the start of the mob's own turn, with its snapshot as it is then, followed by what `sense` returned. Its orders, below, apply only if the call succeeds, and only the last of each kind counts, so a `mob_stop` followed by a `mob_navigate` in one `act` counts as the `mob_navigate`.

A mob whose `sense` fails, is skipped or returns more than 4 KiB, or that dies after it, gets no `act` that tick. In both calls `entity_snapshot` and `entities_in_box` read mobs, and `random_u64` draws from a stream of the plugin's own, apart from vanilla's randoms, so a recording replays the same. `[mob_ai]` in `plugins/overrides.toml` pins a type to a plugin, as `"minecraft:zombie" = "homing"`. Claims change only between ticks: when the plugin in use is disabled, its mobs keep its claim, with no orders, until the next tick, and then the next claim takes the type over, or they go back to their goals.

Both calls read blocks with `block_get`, `blocks_read` and `world_top_y`, in the calling region of the mob's world. In `sense` the blocks are as they were before any entity moved; in `act` they're as they are when the mob's turn begins, with what earlier turns changed. `blocks_read` takes at most 4,096 blocks, such as a 16 by 16 by 16 cube. Outside the region these return `out_of_region`, and where a chunk isn't fully loaded, `not_found`. See [Worlds and blocks](worlds-and-blocks.md#blocks).

The orders, all on the mob itself:

| Order | Does | Applies |
| --- | --- | --- |
| `mob_navigate` or `mob_stop` | Walks to a point, or drops its path. | Where its goals would run. |
| `mob_look_at` | Turns its head toward a point. | Where its goals would run. |
| `entity_set_velocity` | Sets its motion. | Where its goals would run. |
| `mob_set_target` | Takes up a target, or drops it. A target it can't attack leaves it with none: a dead entity, a player in creative or spectator mode, a ghast, one an iron golem won't attack, or a tame mob's owner. A mob with an owner takes up only what a tame wolf would for its owner: not its owner, a creeper, a ghast, a tame wolf with the same owner, any other tame animal or tamed horse, or a player its owner can't harm, and no player while its owner is offline. A target it may not take still returns `ok`, and leaves it with no target. A creeper ordered to take a goat keeps the target it had, as in vanilla. | Where its goals would run. |
| `mob_attack` | Hits an entity it could take as a target, within its reach and in sight, as a melee goal does. An entity it may not take, or one out of reach or sight, still returns `ok`, and nothing is hit. The host adds no cooldown between hits. A mob whose type has no attack damage, such as a cow or a horse, gets `unsupported`, as does a tiny slime, which hurts nothing. A mob with an attack damage but no melee attack in vanilla, such as a guardian, an evoker, an illusioner, a witch, a wither, a parrot or a rabbit, strikes for that damage, and a slime or magma cube for its size; a creeper swings and deals nothing. A magma cube's ordered strike deals its size, without the 2 its touch adds. | Where its goals would run. |
| `entity_damage` | Hurts it as `/damage` does, by the attacking mob if one is given. | As the call returns. |
| `entity_heal` | Heals it. | As the call returns. |
| `entity_add_effect` or `entity_remove_effect` | Gives it an effect as `/effect give` does, or takes one off. Each effect is its own kind. | As the call returns. |

Orders that apply as the call returns go in the order of their last calls, and once one kills the mob, none of its other orders apply. A target or attacker is a mob or player in the region: one in another region is `out_of_region`, one that's gone is `stale_handle`, and the mob itself as a target is `bad_argument`. No player is credited with a plugin's damage or with a hit it orders: an attacker that is a player, or a tame animal or horse with an owner, is `bad_argument`, and a tame wolf whose type a plugin replaces gives its owner nothing for what it deals. Under wraps alone, only the hits its orders deal give its owner nothing. A mob a player hurt in the last 100 ticks still counts as that player's kill, as with `/damage` in vanilla.

Events, tasks and commands can also give `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` and `mob_attack` to a mob even when a plugin replaces its AI. The provider's order wins if both give one of the same kind. See [Mob orders](entities.md#mob-orders).

When no plugin replaces a type any more, or another plugin takes it over, its mobs drop the target the plugin gave them as the next tick begins; until then, a plugin disabled during the tick keeps its claim, with no orders. A change in a type's wraps alone drops nothing, as its goals still run. Effects a plugin gave persist, as `/effect give` leaves them.

`sense` can call [query-only services](services.md). `act` can also call services listed in `act_services`, with records and acting-mob orders staged until `act` succeeds.

### Wraps

A `"mob_ai"` claim without `replace: true` wraps the type's AI instead of replacing it. Each tick, a type's claims run as one chain: its wraps, the highest `priority` first and then the plugin that loaded first, then the replacement that wins as [Who wins](#who-wins) says, then vanilla's AI. A `[mob_ai]` pin picks the replacement and leaves the wraps alone. The host calls the first layer, and each layer's `sense` and `act` can hand the call on:

- `provider_call_next(claim, input)` runs the next layer's same op with `input` and returns its output. `claim` is the claim the call came for, and `input` is the whole input, its op first, as the layer got it or changed.
- `provider_call_vanilla(claim, input)` skips the rest of the chain and runs vanilla's.
- Vanilla's `sense` returns nothing, and vanilla's `act` runs the mob's goals.

The host passes input and output through as they are. Each of the two functions runs once in an op: a second call returns `wrong_phase`. A layer that calls neither ends the chain there.

With `@override`, the claim's part has both as functions that take the op and the rest of the input as the function got them:

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "watchers")
pub struct Watchers {
    zombies: Zombies
}

// Zombies keep their goals, but look at the middle of the world.
@override("mob_ai", target: "minecraft:zombie")
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let out = try Zombies.call_next(ctx, op, input)
    if op == 1 and input.len() >= ENTITY_SNAPSHOT_SIZE {
        let me = EntitySnapshot.read(input, 0)
        try ctx.mob_look_at(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    }
    return out
}
```

The goals run where the chain reached vanilla among the layers' orders. Orders given before that apply before the goals run, and orders given after it apply after them: a `mob_set_target` before `provider_call_next` is the target vanilla's melee goal goes on with, and a `mob_look_at` after it wins over `LookAtPlayerGoal`. Only the last of each kind counts on each side. Hurt, heal and effects apply as the first layer's `act` returns, wherever they came. Where the chain never reaches vanilla, no goals run that tick, and running goals stay as they were, neither ticking nor stopping. Goals plugins added with `goal_add` run with the type's goals.

A layer's call runs on its caller's time as a service's call does, by the rules in [Services](services.md#time): it starts only while its caller has more than its 1 ms reserve left, its cap is the smaller of its own budget and what its caller has left less that reserve, and one that's stopped or ends late is undone with `budget_exceeded` or `service_failed`. The difference is that a layer's time is its own, out of its own tick budget, and isn't charged to its caller. Only the layer that ran over is at fault: an inner layer that ended in its time isn't blamed when an outer one runs over after it.

A layer whose call fails, faults or runs out of time hands that status to the layer that called it, and its orders are dropped. That layer can go on, for example with `provider_call_vanilla`. A chain of calls goes at most 4 deep, as services' do: in a chain of more than 5 layers, the fifth one's call on returns `denied`.

When a layer's plugin is disabled during a tick, the calls that reach it return `stale_handle`. From the next tick, the chain runs without it, as with a replacement.

A permissions provider can be a layer too. A check it can't answer now, because it is running up the chain or is the plugin asking from inside its own `act`, gets the node's default, which is cached for the tick as any answer is. A provider that needs its own answers there should keep them in its own state, not ask the host.

## Brain schedules

Use `brain_sensor_edit` and `brain_behavior_edit` at load time to remove or reorder native entries on Brain mobs such as villagers. No AI claim is needed. A behavior position is relative to its activity.

## Mob goals

A plugin can change a goal-driven mob type's goals without taking over its AI: take a vanilla goal out with `goal_remove`, give one another priority with `goal_move`, or add a goal of its own with `goal_add`, which `@goal` calls for you. These need the `providers` capability and work only while the plugin loads. Each applies to every mob of the type: those made from then on, and those already loaded from the next tick.

```calx
import calcite.{AbiError, Entity, EntitySnapshot, GOAL_PHASE_CAN_CONTINUE, GOAL_PHASE_CAN_USE, GOAL_PHASE_START, GOAL_SELECTOR_GOALS, GlobalCtx, RegionCtx, Vec3}
import calcite.attrs.{goal, plugin}
import calcite.kit.{Part}

@plugin(id: "homebound")
pub struct Homebound {
    edits: Edits
    go_home: GoHome
}

// Zombies don't break doors, and look around before they stroll.
pub struct Edits {}

impl Part for Edits {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.goal_remove(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("BreakDoorGoal"), -1)
        try ctx.goal_move(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("RandomLookAroundGoal"), 8, 6)
    }
}

// A zombie more than 32 blocks from the middle of the world walks back, unless a goal
// with a lower number, such as its attack at 2, holds its legs.
@goal("minecraft:zombie", priority: 4, flags: 1)
pub fn go_home(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool ! AbiError {
    let far = me.x * me.x + me.z * me.z > 1024.0
    if phase == GOAL_PHASE_CAN_USE or phase == GOAL_PHASE_CAN_CONTINUE {
        return far
    }
    if phase == GOAL_PHASE_START {
        try ctx.mob_navigate(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    return false
}
```

Goals are named by their vanilla class name without its package, such as `RandomStrollGoal`, in the type's goals (`GOAL_SELECTOR_GOALS`, 0) or its target goals (`GOAL_SELECTOR_TARGETS`, 1), at the priority the type adds them, or -1 for every priority.

- A name no vanilla goal has returns `not_found`, as it's a typo.
- A name the type doesn't add, or adds only in some states, such as `BreakDoorGoal`, which a zombie adds only when it can break doors, is accepted. It applies wherever the type adds the goal, including later, when a weapon or the difficulty changes and the mob adds the goal again.
- An edit of a goal that an earlier edit already covers, by this plugin or another, at the same priority or with either at -1, returns `conflict`, so the plugin that loaded first keeps the goal. Two edits of one goal never combine.
- A goal moved onto a priority another goal holds keeps its place in the order the type adds its goals, which is the order the selector asks them in: of two goals with the same priority, the one the type adds first is asked first. As in vanilla, a goal takes the controls of a running goal only when its priority number is lower, so goals of equal priority don't replace each other.

A removed goal stays in the list but never starts, and draws no randoms, so the rest of the goals run as they would without it. One that's running when the edit applies stops at the mob's next full goal tick through its own `stop`.

`@goal(target, priority:, flags:, targets:, every_tick:)` goes on `fn(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool`, which may also fail with `AbiError`. It adds the goal after the type's own, at `priority`, 0 or more. `flags` are the controls it takes, added together: 1 move, 2 look, 4 jump, 8 target. `targets: true` adds it to the target goals. `every_tick: true` ticks it every tick, where most vanilla goals tick every other tick. Goals that several plugins add to one type come in load order.

The goal's selector calls the function through `"mob_ai"`'s op 2, `goal`, with the goal's handle as the target. No `"mob_ai"` claim is needed. `phase` is one of these, and `me` is the mob as it is at the call:

| Phase | Value | Asked | Answer |
| --- | --- | --- | --- |
| `GOAL_PHASE_CAN_USE` | 0 | At each full goal tick, every other tick, while it isn't running and each of its controls is free or held by a running goal with a greater number. | Whether it starts. |
| `GOAL_PHASE_CAN_CONTINUE` | 1 | At each full goal tick while it runs. | Whether it goes on. |
| `GOAL_PHASE_START` | 2 | As it starts. | Not read. |
| `GOAL_PHASE_STOP` | 3 | As it stops: it said no, a goal took its controls, or its controls were disabled, as when the mob rides. | Not read. |
| `GOAL_PHASE_TICK` | 4 | While it runs, every other tick, or every tick with `every_tick`. | Not read. |

The calls run on the server's thread in the middle of the mob's turn, and what they may do depends on the phase:

- `can_use` and `can_continue` only read, as `sense` does. `block_get`, `blocks_read`, `world_top_y`, `entities_in_box`, `entity_snapshot` and `random_u64` work. Functions that change something return `wrong_phase`.
- `start`, `stop` and `tick` may also steer the mob with `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` and `mob_attack`. These apply as the call returns, only the last of each kind, as an `act`'s orders do. `entity_damage`, `entity_heal`, `entity_add_effect` and `entity_remove_effect` return `wrong_phase`.
- `mob_set_target` and `mob_attack` can name any mob within the mob's follow range. A mob other than its target, the mob that hurt it and the mobs its type hunts is read as it was before any entity moved this tick, as `entities_in_box` shows it. `mob_set_target` with a mob out of range clears the target, and `mob_attack` with one does nothing.
- In every phase, blocks read as they are at the call, with what earlier turns this tick changed, while `entities_in_box` and other mobs' handles see the mobs as they were before any entity moved this tick. `goal_remove`, `goal_move` and `goal_add` return `wrong_scope`, functions that change players or send payloads return `wrong_phase`, and `service_call` returns `denied`.

A call that faults, runs out of time or returns an error answers no in `can_use` and `can_continue`, and does nothing in the other phases. A `stop` that its plugin can't answer drops the mob's path where the goal holds the move control, and its target where it holds the target control. A plugin disabled during a tick is asked nothing more and answers no until the next tick. Then its edits are undone: removed goals come back, moved goals go back to their priorities, and its own goals are taken out without a `stop` call, a mob one was running in dropping its path and target as above. A type with `"mob_ai"` claims runs its goals, plugin goals included, only where its chain of claims reaches vanilla, as [Wraps](#wraps) says, so never under a replacement that doesn't call vanilla.

A type with a plugin goal ticks on the server's thread only, never on worker threads, as its goals call into the plugin in the middle of each mob's turn. A plugin goal costs tick time: 200 zombies with one that answers at once, beside 400 other mobs, added 3.7 ms a tick in one region and 1.9 ms across four. Removing or moving goals doesn't take a type off worker threads.

## Path costs

A plugin can change what mobs' paths cost without taking over pathfinding. `path_malus_set` sets a mob type's malus for a [path type](api/types.md#pathtype), vanilla's `setPathfindingMalus`, and `path_block_type_set` gives a block state the path type pathfinding gives it. These need the `providers` capability and work only while the plugin loads.

```calx
import calcite.{AbiError, GlobalCtx, PATH_TYPE_DAMAGING, PATH_TYPE_WATER, REGISTRY_BLOCK, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "thorns")
pub struct Thorns {
    paths: Paths
}

// Zombies keep out of water, and every mob's paths keep a block away from thorns.
pub struct Paths {}

impl Part for Paths {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.path_malus_set(String("minecraft:zombie"), PATH_TYPE_WATER, -1.0f32)
        let thorns = try ctx.registry_register(REGISTRY_BLOCK, String("thorns"), try nbt(#"{template: "minecraft:dead_bush"}"#))
        let state = try ctx.block_states_register(thorns, try nbt(#"{}"#))
        try ctx.path_block_type_set(state, PATH_TYPE_DAMAGING)
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Registering the block also needs the `registries` capability.

- A malus applies to every mob of the type: those made from then on, and those already loaded from the next tick. It holds over the type's own malus and over any change the mob's goals or navigation make to it later, such as a wolf's water malus while it follows its owner. -1 keeps paths out of blocks of that path type, 0 adds nothing, and a greater value adds that much to each step into one.
- A block state's path type applies to every mob from the next tick. The open blocks around it take their types from it as in vanilla: beside a `damaging` state they're `damaging_in_neighbor`, which costs 8 unless a malus changes it. A state can only be given a type a block can have of itself: `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` or `damage_cautious`.
- A vanilla state's ID comes from `block_state_resolve`, such as `minecraft:short_grass`, and the IDs of the plugin's own blocks' states from `block_states_register`.
- A second malus for the same type and path type, or a second path type for the same state, from this plugin or another, returns `conflict`, so the plugin that loaded first keeps it.
- No path search calls the plugin, so mobs keep searching on worker threads, and a recording replays the same.
- A mob keeps a path it has already found until it looks for another, so an edit, and its undo, change only the paths mobs find from then on.

When the plugin is disabled, or reloaded to a version that no longer makes an edit, the edit is undone at the next tick: mobs go back to their type's maluses, with any change their goals made, and states to their own path types.

## Combat

A `"combat"` provider works out a hit's numbers: what armor, Resistance, enchantments and a witch's resistance leave of its damage, what it does against its victim's damage cooldown, and how it pushes its victim. The target is the type of the entity hit, such as `minecraft:zombie` or `minecraft:player`, or `*` for every type. A plugin's claim on a type takes the place of its own `*` claim for that type.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{override, plugin}
import std.bytes.{f32_le, put_f32_le}

@plugin(id: "tough")
pub struct Tough {
    zombies: Zombies
}

// Zombies take half the damage vanilla leaves them.
@override("combat", target: "minecraft:zombie", replace: true, ops: 1)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let vanilla = try Zombies.call_vanilla(ctx, op, input)
    var out = List<u8>()
    put_f32_le(mut out, f32_le(vanilla, 0) / 2.0f32)
    return out
}
```

A hit asks three ops:

- `invulnerability`, op 2, as the hit meets its victim's damage cooldown. It answers with a `CooldownOut`: the hit is ignored, counts for the damage past the last hit's, or counts whole and starts a new cooldown.
- `damage`, op 0, once the hit counts. It answers with the damage left for absorption and health, as a little-endian `f32`.
- `knockback`, op 3, each time the hit pushes its victim: the hurt's own push, an attack's extra push, a sweep's, a projectile's from its weapon, and a player's push from a hit their shield blocks part of. An explosion asks it too, for each living entity it pushes. The input's `KnockbackIn` says which push it is, how hard, what the victim resists of it and its way, with any way vanilla draws at random already drawn. It answers with the victim's new velocity, as a `Vec3`.

`attack_strength`, op 1, runs for player and mob melee before the target's hurt pipeline. It uses the attacker's type, not the victim's, to select the chain. `damage` replaces the prepared base damage; the separate enchantment contribution stays vanilla. For players, `sweep` and `critical` override the prepared decisions, and sweep damage uses the substituted base. Mobs have neither decision: both fields are zero in the input, and their values in the answer are ignored. The [provider reference](api/providers.md#combat) gives each op's input and output bytes.

`sweep`, op 5, runs for each eligible secondary target in vanilla order on the attacker's chain. It can omit a target or replace its base sweep damage before enchantments and attack strength scaling. It cannot add targets, bypass PvP or team rules, or change knockback. Armor stands use only the hit decision.

`shield`, op 4, uses the blocking player's chain after the eligibility checks and before wear. It can change how much damage the shield blocks and the base time the attacking weapon disables it for. The server still applies wear, the attacker's response, pushes, cooldown and sounds.

Each op runs the chain of the type hit: its wraps, on the type and on `*`, the highest `priority` first and then the plugin that loaded first; then one replacement, a claim on the type itself where one covers the op and else a `*` claim, picked as [Who wins](#who-wins) says; then vanilla. `[combat]` in `plugins/overrides.toml` pins the replacement for a type or for `*`, as `"minecraft:zombie" = "tough"`. A type's pin picks among the `*` claims where no plugin claims the type itself, and a `*` pin passes by a type its plugin claims on its own. A layer hands the op on once, with its part's `call_next` or its `call_vanilla` but not both, and with the op's whole input, changed or not. A second call gets `wrong_phase`. Vanilla's answer is worked out from that input alone, so a wrap can change a hit by changing what it hands on. `ops:` on `@override`, or `provider_claim_ops`, limits a claim to some ops, `1 << op` for each. For the others, the chain runs as if the claim weren't there.

Ops run on the server's thread in the middle of the hit, and only read: functions that change something return `wrong_phase`, and `service_call` and `event_fire` return `denied`. The victim's `EntitySnapshot` and the `DamageSource` in the input are the hit's own, live. Other entity reads are not live. `entity_snapshot`, `entities_in_box` and the player reads see the victim's level as the tick began, before its packets, or, for a hit in a task between ticks such as an RCON command's, as that task began, or, for one that plugins' changes between ticks outside a task bring about, as those changes are applied. An attacker that moved earlier in the tick is read where it was then, and a projectile isn't found. An attacker who respawned, changed dimension or joined since is named in the `DamageSource` by the handle they have now, which `entity_snapshot` doesn't know yet, so it gives `stale_handle`. After a reload in the tick, entities are read as the reload ended. Block reads are live at the hit, as in [Mob goals](#mob-goals). `random_u64` draws from a stream of the plugin's own, apart from vanilla's randoms, so a recording replays the same.

A call that faults, runs out of time, returns an error or answers out of range gets vanilla's answer for that hit, as does the op when its first layer's plugin was disabled during the tick. Where a later layer fails, the layer that handed it the op gets no answer and a status: `service_failed` where it faulted, answered out of range or ran past its own time, `budget_exceeded` where the handing layer's time ran out, `stale_handle` where its plugin was disabled during the tick, or else the error it returned. The handing layer then answers or fails on its own. Out of range is a `damage` answer that isn't 4 bytes, or is negative, NaN or infinite; or an `invulnerability` answer that isn't a `CooldownOut`, has an unknown outcome, is `full` with a cooldown outside 0 to 1200 ticks, or is `excess` for damage no more than `last_hurt`; or a `knockback` answer that isn't a `Vec3`, or has a part that's NaN, infinite or more than 10 either way.

A mob whose type a claim covers for `damage`, `invulnerability` or `knockback` ticks on the server's thread, never on a worker thread, as its hurts call into the plugin in the middle of its turn. A `*` claim covering those ops therefore keeps every living mob on the server's thread, but for the types its plugin claims on their own for none of those ops, and the server logs a line at load for each plugin that makes one. Claim the types you change instead, or limit a `*` claim with `ops:` to ops that don't keep mobs there. A `minecraft:player` claim keeps no mob there.

Moving mobs to the server's thread can order their effects, such as the IDs and seeds of their drops, differently against mobs in other regions, so the packets can differ from a run with no plugin, even where every layer hands each op on unchanged and each hit gets vanilla's answer. They're the same on one worker or many and on a replay. `mob_ai` claims move mobs in the same way.

## Block rules

A `"block_rules"` provider takes over what a block does, vanilla or custom. The target is the block's ID, such as `minecraft:redstone_lamp`, or a custom block's. `*` fails with `unsupported`, as a claim on every block would make every neighbor update a plugin call. A plugin can claim a custom block another plugin adds, even one that loads after it. A target that names no block once every plugin has loaded claims nothing.

```calx
import calcite.{AbiError, BLOCK_RULE_ACTION_KEEP, BlockRuleAnswer, RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "steady")
pub struct Steady {
    lamps: Lamps
}

// Redstone lamps stay as they are when a block beside them changes.
@override("block_rules", target: "minecraft:redstone_lamp", replace: true, ops: 1)
pub fn lamps(_ctx: RegionCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    return BlockRuleAnswer { action: BLOCK_RULE_ACTION_KEEP }.encode()
}
```

`neighbor_changed`, op 0, runs where vanilla's `neighborChanged` would: when a block beside the claimed block changes, for every kind of neighbor update, and also for blocks such as stone that vanilla's fast paths skip. Its input is a `BlockNeighborCall`, and it answers with a `BlockRuleAnswer`:

- `vanilla`: the block's own code runs, as with no claim. For a custom block, that's its template's code and then its `neighbor` callback.
- `keep`: nothing runs, and the block stays as it is. A custom block's `neighbor` callback doesn't run either.
- `set`: the block becomes the answer's state, as `setBlock` does with flags 3, and nothing else runs, the callback included.

`random_tick`, op 1, takes a `BlockTickCall` and returns the same `BlockRuleAnswer`. It runs only for states that already tick randomly. For a custom block, only `vanilla` runs its template and then its `random_tick` callback. The fluid still gets its separate random tick based on the state at the hit.

`redstone_power`, op 2, runs when the level asks a claimed block for weak or direct power. Its input is a `BlockPowerCall`: `face` is the vanilla direction from the reader toward the block, and `direct` is 0 for weak power or 1 for direct power. Return one little-endian `i32` from 0 to 15. A claim changes neither whether the block is a signal source nor whether it conducts, and never runs in world generation. To claim just this operation, pass `ops: 4`, or call `provider_claim_ops` with mask 4 when loading.

The [provider reference](api/providers.md#block_rules) gives each op's input and output bytes.

Each op runs the block's chain: its wraps, the highest `priority` first and then the plugin that loaded first; then one replacement, picked as [Who wins](#who-wins) says; then vanilla. `[block_rules]` in `plugins/overrides.toml` pins the replacement for a block, as `"minecraft:redstone_lamp" = "steady"`. A layer can call its part's `call_next` and `call_vanilla` at most once each. Vanilla's neighbor answer is `vanilla`, which runs the block's code after the chain returns. Its power answer reads the block's current vanilla power without entering the chain again. A chain that hands every op on changes nothing. A tick runs the claims of the plugins enabled as it starts.

Ops run on the server's thread in the middle of the update, and only read: functions that change something return `wrong_phase`, and `service_call` and `event_fire` return `denied`. Block reads are live, as the level is at the update. `random_u64` draws from a stream of the plugin's own, apart from vanilla's randoms, so a recording replays the same.

A call that faults, runs out of time, returns an error or answers out of range gets vanilla's answer for that update or power read. For neighbors, out of range is a malformed `BlockRuleAnswer`, an unknown action, or `set` with a state the server doesn't have. For power, it's anything other than one `i32` from 0 to 15. A circuit can fall back to vanilla power mid-tick if its plugin runs out of tick budget.

## Fluid rules

Claim `minecraft:water` or `minecraft:lava`, including water held in waterlogged blocks. Claims can wrap or replace either operation with mask `1` for `scheduled_tick`, `2` for `spread`, or `3` for both. Calls can read the live world but cannot change it.

`scheduled_tick` runs only if a scheduled tick still matches the live fluid. Answer with vanilla, keep the cell unchanged for this tick, or override the drop-off, slope distance, base delay and source conversion. `spread` runs just before each selected placement. A veto skips that placement without searching for another destination.

Vanilla delegation returns a marker without applying changes. The server applies the final answer once and uses vanilla on a failed or invalid answer. Chunk post-processing, bubble columns, random lava ticks and entity currents do not call this provider.

## Pathfinding

Claim `pathfinding` for a mob type in replace or wrap mode. `provider_claim_ops` selects `find_path`, `node_cost`, or both. `find_path` receives one or more consecutive `BlockPos` goals with no count; the single-goal layout is unchanged. A replacement path uses the goal closest to its last waypoint by Manhattan distance, breaking ties in input order. `node_cost` still applies only to single-goal searches.

`find_path` returns ordered `BlockPos` waypoints, or an empty answer for no path. Pass the original input to `provider_call_next` to hand off to the next claim. `provider_call_vanilla`, or `provider_call_next` past the last claim, returns a single zero byte as a vanilla marker, not a path. Plugins can pass the marker through or replace it, but cannot inspect or modify the vanilla path. After the chain returns, the server runs one unpriced vanilla search if the final answer is the marker, the call faults, or the answer is invalid. A valid replacement runs no search. `node_cost` only prices searches not intercepted by `find_path`. It replaces the candidate's vanilla malus; a negative answer blocks the node.

## Providers

Each provider names the feature it needs. A plugin can check a feature with `has_feature` before relying on it.

| Provider | Feature | Ops | What it covers |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`, 1 `spawn_position`, 2 `locate_structure`, 3 `init`, 4 `shutdown`, 5 `locate_biome`, 6 `base_height` | Chunk generation for a dimension, whole or by stage. See [World generation](worldgen.md). |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`, 1 `save`, 2 `flush` | The older whole-chunk storage ops, which can't be claimed. A plugin offers a world's storage with `storage_claim` instead. Its store files support `storage_file_read_at`, `storage_file_write_at`, and `storage_file_size`. `storage_current_handle` returns the store handle on any storage call. See [chunk storage](STORAGE.md). |
| `"mob_ai"` | `providers` | 0 `sense`, 1 `act`, 2 `goal` | A mob type's AI, in a read-only phase and a changing phase, and the goals plugins add. |
| `"pathfinding"` | `providers` | 0 `find_path`, 1 `node_cost` | Path searches and node costs for mobs. |
| `"spawning"` | `providers` | 0 `natural`, 1 `special`, 2 `spawner_block`, 3 `trial_spawner`, 4 `caps`, 5 `raid_wave`, 6 `spawner_minecart` | Natural and special spawners. |
| `"combat"` | `providers` | 0 `damage`, 1 `attack_strength`, 2 `invulnerability`, 3 `knockback`, 4 `shield`, 5 `sweep` | Damage, armor, enchantments, knockback, sweeps, shields and the damage cooldown. See [Combat](#combat). |
| `"physics"` | `providers` | 0 `move` | Pre-collision travel of claimed server-controlled mobs. |
| `"block_rules"` | `providers` | 0 `neighbor_changed`, 1 `random_tick`, 2 `redstone_power` | Block behavior, for custom and vanilla blocks. See [Block rules](#block-rules). |
| `"fluid_rules"` | `providers` | 0 `scheduled_tick`, 1 `spread` | Scheduled water and lava spread. See [Fluid rules](#fluid-rules). |
| `"loot"` | `providers` | 0 `roll` | Loot table rolls. See [Loot](#loot). |
| `"recipes"` | `providers` | 0 `match` | Recipe matching and results. See [Recipes](#recipes). |
| `"trades"` | `providers` | 0 `offers` | Villager and wandering trader offers. |
| `"auth"` | `providers`, `auth` | 0 `login` | [Direct offline logins and trusted local identities](#authentication). |
| `"permissions"` | `providers` | 0 `check` | Permission checks. |
| `"view"` | `providers` | 0 `chunk`, 1 `entity` | What each player is sent, for per-player blocks and disguises. |
| `"feature"` | `feature_types` | 0 `place` | A feature type of the plugin's, for the features of data packs. See [Feature types](worldgen.md#feature-types). |

The [provider reference](api/providers.md) gives each op's input and output bytes.

Routed today: `"auth"`, `"block_rules"`, `"combat"`, `"feature"`, `"fluid_rules"`, `"loot"`, `"mob_ai"`, `"pathfinding"`, `"permissions"`, `"physics"`, `"recipes"`, `"spawning"`, `"trades"`, `"worldgen"`. Claiming any other provider fails with `unsupported`, so a plugin with an `@override` for it doesn't load. Every op of these providers is called. A `"worldgen"` claim made without `stages:` covers only the `terrain` stage.

Claim `spawning` on a namespaced mob category such as `minecraft:monster` for `natural`, or on `minecraft:phantom`, `minecraft:patrol`, `minecraft:cat`, `minecraft:zombie_siege` or `minecraft:wandering_trader` for `special`. Both ops return a binary NBT list (empty to suppress) or byte `0` for vanilla. Use `provider_claim_ops` to enable `caps` on a category and override its global, region, or local limit. Claim `minecraft:spawner` or `minecraft:trial_spawner` to delegate, skip, or replace the SpawnData for a due cycle or attempt. Chunk generation stays outside this provider.

Claim `minecraft:spawner_minecart` separately for `spawner_minecart` (op 6, API 1.126). The server asks once before the `SpawnCount` tries of a due cycle. Use `cart` to identify the cart in this call, even if two share a block. The handle grants no entity access. Do not cache it. `world` identifies the dimension and `pos` is the block containing the cart. Return byte `0` to use `spawn_data`, byte `1` to skip all tries without resetting the delay, or a replacement SpawnData compound for this cycle only. A malformed reply or an unknown or player entity type leaves the original data in use.

Claim `minecraft:raid` for `raid_wave`. The server calls it once after picking the wave block, before drawing the composition. Delegation returns the vanilla marker, not the drawn mobs. A skip advances one wave and keeps the usual countdown. The server validates the whole replacement against vanilla maxima for each type, difficulty, wave and bonus status, including the usual riders it adds and mounts. Positions stay inside the selected block at vanilla height. The host keeps raid state, bossbar, omen, captains, raider tracking and wave counting.

For a patrol replacement, the first accepted pillager leads the patrol; the server applies vanilla patrol setup to the pillagers. For each accepted wandering trader in a trader replacement, the server sets its home, looks for places for its two leashed llamas, and resets the trader spawn chance.

`"physics"` runs `move` before collision during a claimed, server-controlled mob's own travel. Claim a concrete vanilla mob type; wraps run by priority, then load order, followed by the winning replacement. The read-only call receives the live subject snapshot and desired displacement. Return a finite vector up to 10 blocks on each axis or hand the original motion on unchanged. Invalid answers use vanilla. Collision, fall damage, block effects and the motion of players, vehicles and projectiles stay vanilla.

## Loot

Provider 8, op 0 (`roll`), runs after the server rolls a loot table that a plugin claims. Claim one table by its full ID, such as `minecraft:gameplay/piglin_bartering` or `minecraft:entities/blaze`. Wraps run by descending priority, then load order, followed by the winning replacement.

The server rolls the table before it asks, so a claim never changes what vanilla draws. Delegate once with the original input. `provider_call_next` goes to the next layer or to vanilla, and `provider_call_vanilla` returns the stacks already rolled.

With `import calcite.loot_roll.{LootRoll}`, use `try LootRoll.read(op, input)` in an `@override` handler or `try LootRoll.from_input(input)` for the full `invocation_input` buffer. The snapshot keeps the saved `tool` and each entity role optional. For example, `attacking_player` can be absent, and its `player` profile is optional too. Unknown fields are ignored. A wrong op, malformed fields or trailing bytes give `bad_layout`. Pass the original bytes on unchanged.

The input is the little-endian `u32` op ID, then a nameless NBT compound. A field the roll doesn't have is left out.

| Field | Type | What it is |
| --- | --- | --- |
| `table` | string | The table's ID. |
| `seed` | long | The roll's own seed, or 0 if it draws from the table's random sequence or the world's random. |
| `world` | long | The world's handle. |
| `luck` | float | The luck the roll used. |
| `origin` | list of three doubles | Where the roll happens. |
| `tool` | compound | The tool, as a saved item stack. |
| `state` | int | The ID of the block state, as `block_get` gives it. |
| `damage_type` | string | What killed the entity, such as `minecraft:player_attack`. |
| `this`, `attacker`, `direct_attacker`, `attacking_player`, `interacting_entity`, `target_entity` | compound | The entities, under vanilla's names for them. |

Each entity has a `type` string and, where known, `pos` (three doubles) and `entity`, its handle as a long. A player also has `player`, their handle as a long, and the strings `uuid` and `name`. For a mob's death, `this` is the mob and `attacking_player` is the player credited with the kill.

Return a nameless NBT list of saved item stacks (`id`, `count`, `components`). An empty list drops nothing. The server uses vanilla's stacks if the call fails or any stack doesn't read, is larger than its item stacks, or the list has over 1024 stacks. Calls can't change the world, and the input is all they get to read about the roll. Use the handles to match entities and players from events, or keep them for a later call. `random_u64` draws from a stream of the plugin's own.

The server asks about mob, player and armor stand deaths, piglin barters, fishing, shearing, brushing, picking berries, carving pumpkins, tilling, gifts and items mobs leave behind, mob equipment, trial spawners, vaults, advancement rewards and `/loot` with a named table.

It doesn't ask about these rolls:

- Block drops, including `/loot mine`. Change those through `drops` in the `block_break` event.
- Chests, other containers and chest vehicles.
- What a dispenser gets by using an item on a block, such as shearing a beehive.
- A table inside another table. Claim the outer one.
- A table written inline, and the item a vault shows.
- What a [live instance](live-instance.md) rolls or kills in its own calls.

To add pools to a table, including one of these, use [`loot_table_add`](registries.md#loot-tables).

Claiming a vanilla table under `blocks/`, `chests/`, `barrels/`, `dispensers/` or `pots/` fails with `unsupported`, except the vault rewards `minecraft:chests/trial_chambers/reward` and `minecraft:chests/trial_chambers/reward_ominous`. The server can't tell where a data pack rolls its own tables, so a claim on one loads even if it's never asked about.

## Recipes

Provider 9, op 0 (`match`), runs when the server looks for the recipe that fits some items. Claim one recipe type: `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` or `minecraft:campfire_cooking`. Any other type fails with `unsupported`. Wraps run by descending priority, then load order, followed by the winning replacement.

The server looks for vanilla's match before it asks. Delegate once with the original input. `provider_call_next` goes to the next layer or to vanilla, and `provider_call_vanilla` returns the match already found.

The input is the little-endian `u32` op ID, then a nameless NBT compound.

| Field | Type | What it is |
| --- | --- | --- |
| `type` | string | The recipe type. |
| `world` | string | The ID of the world it's in, such as `minecraft:the_nether`. |
| `inputs` | list of compounds | A saved item stack for each place, always with a count of 1, or an empty compound for an empty place. Smithing has the template, the base and the addition. Cooking has one item. |
| `width`, `height` | int | Crafting only: the size of the grid, without its empty rows and columns at the edges. |
| `crafter` | byte | Crafting only: 1 if a crafter asks. |

Return no bytes if no recipe fits. Otherwise return a nameless NBT compound.

| Field | Type | What it is |
| --- | --- | --- |
| `recipe` | string | The ID of a recipe that exists and has this type. |
| `result` | compound | Optional. The item stack it makes, with any components. Without it, what the recipe itself makes of these items. |
| `remaining` | list of compounds | Optional, crafting only: what's left in each place, in the order of `inputs`, or an empty compound for nothing. Without it, each item leaves what it does in vanilla. |

Answer from the input alone. The server keeps an answer for each world until the recipes or the claims change, and it doesn't say who crafts. A furnace or a campfire asks again after 20 ticks.

A recipe added with `recipe_add` that has `calcite:by_claim` set to true matches only where a claim names it.

If a call crashes, runs out of time, returns an error or gives an answer that can't be read, the log says so and vanilla's match counts. A recipe with `calcite:by_claim` doesn't match then. The next change to the items asks again.

`recipe_match` and loot tables that smelt an item don't ask.

## Trades

Provider 10, op 0 (`offers`), runs only when the server draws new offers. Claim `minecraft:villager` or `minecraft:wandering_trader`. Wrappers run by descending priority, then load order, followed by the winning replacement. Delegate once with the original input: `provider_call_next` goes to the next layer or to vanilla; `provider_call_vanilla` returns the same vanilla batch without drawing again.

The little-endian `u32` op ID precedes an unnamed-on-the-wire NBT compound with `trader` and `profession` strings and a `level` int. Wandering traders use `minecraft:none` and level 1. Return a nameless NBT list of saved offer compounds (`buy`, `sell`, optional `buyB`, and saved price, stock and XP fields). An empty list suppresses the batch; a fault or invalid list falls back to vanilla. The server still owns restock, prices, payments and XP.

In an `@override`, pass `op` and `input` to `TradeDraw.read`. For a raw invocation use `TradeDraw.from_input` with the op still attached. This helper takes the reply from `call_next` and appends a book to a level 2 librarian’s offers.

```calx
import calcite.{AbiError}
import calcite.trade_offers.{TradeDraw, TradeItem, TradeOffer, read_offers, write_offers}

fn add_book(op: u32, input: List<u8>, delegated: List<u8>) -> List<u8> ! AbiError {
    let draw = try TradeDraw.read(op, input)
    if draw.profession != "minecraft:librarian" or draw.level != 2 { return delegated.copy() }
    var offers = try read_offers(delegated)
    var book = TradeOffer.new(TradeItem.new("minecraft:emerald"), TradeItem.new("minecraft:book"))
    book.buy_b = some(TradeItem.new("minecraft:leather", 2))
    book.xp = 3
    offers.push(book)
    return try write_offers(offers)
}
```

`read_offers` returns independent copies in draw order. Each `TradeItem` has a count from 1 to 99. Costs match the listed components exactly. Only the result allows removal with an empty compound under a `!` key. `write_offers` checks the saved numbers and a 1 MiB limit on both encoded and accounted size. The server validates item and component names and calculates the customer’s price.

Here the customer pays four emeralds for a compass with a custom name and an enchantment glint.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.trade_offers.{TradeCosts, TradeItem, TradeOffer}

pub fn custom_trade(ctx: RegionCtx) -> TradeOffer ! AbiError {
    var compass: ItemEdit = try new_item("minecraft:compass")
    try compass.named("North Star")
    try compass.glint(true)
    let emeralds = try new_item("minecraft:emerald", 4)
    var costs = TradeCosts.new()
    try costs.add(try TradeItem.cost(ctx, emeralds))
    return try costs.offer(try TradeItem.result(ctx, compass))
}
```

A cost requires each component set explicitly, even a value equal to the item’s default. Use `reset` to leave that component out of the price. Use `item.edit(ctx)` to turn a cost or result back into an `ItemEdit`. It fails for a cost with a count above the stack limit. Costs can't remove components. After `remove_data`, call `reset("custom_data")` too. The conversions reject `calcite:inactive_enchantments` at the root and extra saved fields.

Start with an empty draft from `TradeCosts.new()` or copy the costs with `offer.costs()`. Use `add` to append a cost and `replace` to replace the list. `items()` returns a copy in order. `remove(0)` removes and returns the first cost. `costs.offer(sell)` and `offer.with_costs(costs)` require one or two costs.

`offer.adjust_item(ctx, item)` copies a valid stack and changes only the count, using the offer's saved terms and that stack's own limit. Stock and customer data stay the same. It calls `trade_price`, from API 1.140.

Use `offer.adjusted_buy(ctx)` for the first cost with its saved adjustment, or `offer.villager_buy(ctx, 10, some(0))` for a customer with reputation 10 and Hero of the Village I. Omit the last argument for no effect. Both return a copy with demand and the stack limit applied. Neither changes the second cost, checks stock or opens a menu. Both call `trade_price` with one offer.

Set `offer.keep_special_price = true` to keep `special_price` across customers and restocks. This skips reputation and Hero of the Village, including surcharges. Demand can still change the price. Use a zero multiplier to ignore demand too.

Before relying on `keep_special_price` or `trade_price`, check that `ctx.abi_version()` returns at least `0x1008c` (API `1.140`). Older servers accept an `api_version` with the same major version. They discard the flag as soon as they draw the offer, so the next customer can silently change the special price. Vanilla also ignores the flag.

To quote a price in a region, pass the `i64` value from `weighted()` directly to `villager_buy`. This example assumes no Hero of the Village effect. If the villager has no gossip or no entry for the customer, reputation defaults to zero. Read errors still propagate.

```calx
import calcite.{AbiError, Entity, RegionCtx, STATUS_UNSUPPORTED, Uuid}
import calcite.gossip.{VillagerGossip}
import calcite.trade_offers.{TradeItem, TradeOffer}

pub fn customer_quote(ctx: RegionCtx, villager: Entity, customer: Uuid, offer: TradeOffer) -> TradeItem ! AbiError {
    if (try ctx.abi_version()) < 0x1008c { fail AbiError { code: STATUS_UNSUPPORTED } }
    var reputation: i64 = 0
    if let saved = try VillagerGossip.read(ctx, villager) {
        if let points = saved.by_target.get(customer) { reputation = points.weighted() }
    }
    return try offer.villager_buy(ctx, reputation)
}
```

Reference: [provider](api/provider.md), [providers](api/providers.md).
