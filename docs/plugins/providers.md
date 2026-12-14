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

`@override("name", target:, replace:, priority:)` goes on `fn(ctx, op: u32, input: List<u8>) -> List<u8>`, which may also fail with `AbiError`. `op` is the operation's ID from the table below and `input` is the rest of its input. `target` is what the claim covers, such as `minecraft:overworld`, and defaults to `*`, everything. `replace: true` replaces the system. The host only takes replacements today: without `replace: true` the claim is a wrap, which fails, so the plugin doesn't load.

Claiming a provider needs the `providers` capability, which only the operator grants:

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## Who wins

When several plugins claim the same system and target, the highest `priority` wins, then the plugin that loaded first. The operator can pick the winner in `plugins/overrides.toml`:

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

A pin for a dimension beats the `*` pin. A pin naming a plugin that has no claim is logged and ignored.

## Calls

| Call | Returns | Fails with |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | The claim. `@override` makes it for you, while the plugin loads. | `missing_capability` without `providers`. `unsupported` for a provider the host doesn't route, `"worldgen"` without the `worldgen` feature, or a `"mob_ai"` wrap, `*` or type that isn't a goal-driven mob. `bad_argument` for a `"permissions"` or `"worldgen"` wrap, a `"permissions"` target other than everything, a `"worldgen"` target that isn't `*` or a namespaced ID, or a `"mob_ai"` target that isn't a namespaced ID. `conflict` for a second claim on the same target. `wrong_phase` after load. |
| `provider_call_next(provider, input)` | The next provider's output for the current operation. | `unsupported`. |
| `provider_call_vanilla(provider, input)` | Vanilla's output for the current operation. | `unsupported`. |
| `permission_invalidate()` | Nothing. Every cached permission answer expires and online players get fresh command trees. Call it after a player's ranks change. | `denied` unless this plugin is the permissions provider in use, or when called during a permission check. |

Not in the host yet: `provider_call_next`, `provider_call_vanilla`, `auth_complete`. They return `unsupported`.

## Permission checks

A `"permissions"` provider answers every `permission_check`, from plugins and from vanilla's commands. Op 0, `check`, gets the player's handle as a little-endian `u64` and then the node in UTF-8. It returns one byte: 1 granted, 0 denied, 2 no opinion, so the node's default applies.

During a check the provider may read only the player being checked: `player_location` and `player_game_mode` answer for that player, and other players' handles are `stale_handle`. A check result is cached in the region for the rest of the tick.

## Mob AI

A `"mob_ai"` provider replaces the goals of one mob type. The target is the type's ID, such as `minecraft:zombie`. Vanilla still moves the mob, steers its vehicle and runs its sensing. Types whose AI isn't goals, such as villagers, piglins and the ender dragon, can't be claimed yet.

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

- `sense`, op 0, before any entity moves, with the mob's `EntitySnapshot`. It only reads: the mobs it sees are as they were when the tick's `sense` calls began, and functions that change something return `wrong_phase`. What it returns, up to 4 KiB, is handed to `act`.
- `act`, op 1, at the start of the mob's own turn, with its snapshot as it is then, followed by what `sense` returned. Its orders, `mob_navigate`, `mob_stop`, `mob_look_at` and `entity_set_velocity` on the mob itself, apply where its goals would have run, and only if the call succeeds. Only the last of each kind counts: the last `mob_navigate` or `mob_stop`, the last `mob_look_at` and the last `entity_set_velocity`.

A mob whose `sense` fails, is skipped or returns more than 4 KiB, or that dies after it, gets no `act` that tick. In both calls `entity_snapshot` and `entities_in_box` read mobs, and `random_u64` draws from a stream of the plugin's own, apart from vanilla's randoms, so a recording replays the same. `[mob_ai]` in `plugins/overrides.toml` pins a type to a plugin, as `"minecraft:zombie" = "homing"`. When the plugin in use is disabled, the next claim takes the type over, or its mobs go back to their goals.

Neither call can call a service: `service_call` returns `denied`.

## Providers

Each provider names the feature it needs. A plugin can check a feature with `has_feature` before relying on it.

| Provider | Feature | Ops | What it covers |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`, 1 `spawn_position`, 2 `locate_structure` | Chunk generation for a dimension, whole or by stage. See [World generation](worldgen.md). |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`, 1 `save`, 2 `flush` | Where a world's chunks are kept. See [chunk storage](STORAGE.md). |
| `"mob_ai"` | `providers` | 0 `sense`, 1 `act` | A mob type's AI, in a read-only phase and a changing phase. |
| `"pathfinding"` | `providers` | 0 `find_path`, 1 `node_cost` | Path searches and node costs for mobs. |
| `"spawning"` | `providers` | 0 `natural`, 1 `special` | Natural and special spawners. |
| `"combat"` | `providers` | 0 `damage`, 1 `attack_strength` | Damage, armor, knockback and attack strength. |
| `"physics"` | `providers` | 0 `move` | Entity movement, gravity, drag and projectile flight. |
| `"block_rules"` | `providers` | 0 `neighbor_changed`, 1 `random_tick`, 2 `redstone_power` | Block behavior, for custom and vanilla blocks. |
| `"loot"` | `providers` | 0 `roll` | Loot table rolls. |
| `"recipes"` | `providers` | 0 `match` | Recipe matching and results. |
| `"trades"` | `providers` | 0 `offers` | Villager and wandering trader offers. |
| `"auth"` | `providers` | 0 `login` | Login decisions in place of Mojang's session servers. The provider decides with `auth_complete`. |
| `"permissions"` | `providers` | 0 `check` | Permission checks. |
| `"view"` | `providers` | 0 `chunk`, 1 `entity` | What each player is sent, for per-player blocks and disguises. |

The [provider reference](api/providers.md) gives each op's input and output bytes.

Routed today: `"mob_ai"`, `"permissions"`, `"worldgen"`. Claiming any other provider fails with `unsupported`, so a plugin with an `@override` for it doesn't load. Of the `"worldgen"` ops only `stage` is called, and only for the `terrain` stage.

Reference: [provider](api/provider.md), [providers](api/providers.md).
