---
title: Phase 7 Plugin Host Design
description: Settled greenfield design for Calcite's native Calx and WASM plugin host, replaceable game system providers, modded-client extensible registries, Calx compiler prerequisites, official free plugin directory, and server feature integrations.
---

# Phase 7: Plugin Host Design

Status: Settled greenfield design (`D2274`, CAL-30). Supersedes the Phase 0 imagined syntax in `plugins/samples/`; [`HOST_API.md`](../../plugins/api/HOST_API.md) and the guides it lists describe the API as it is now.

## 1. Goals and invariants

Calcite's plugin host serves three goals (D18) without compromising core:

1. **Zero overhead when unused.** Every event hook, game-system provider, and dynamic registry extension sits behind hot bitmasks (`active_hooks`, `active_providers`) or range checks (`id < VANILLA_COUNT`). With no plugin subscribed, core pays a single predicted-not-taken branch and zero allocations, keeping vanilla parity and MSPT untouched.
2. **Maximum extensibility, including full mod ports.** Plugins can observe/cancel events, wrap or replace entire core subsystems (worldgen, mob AI and pathfinding, combat, physics, block/redstone/fluid rules, loot/recipes/trades, dynamic worlds and chunk storage, authentication, and raw protocol packets), and register true custom blocks, items, data components, entities, block entities, fluids, menus, recipes, particles, sounds, and custom Configuration Tasks so full server-side ports of mods like Create can run natively on Calcite with stock Fabric or NeoForge clients.
3. **One host API, two runtimes, identical capabilities.** Native Calx plugins come first for full native speed. WASM plugins come second (sidecar Wasmtime loaded via `std.c.CLibrary`, D17) over the exact same `calcite_v1` ABI and capability model. Any Calx plugin that stays within the host API compiles to both a native shared library and `.wasm` from one source.
4. **Today's Calx, no imagined syntax.** Plugins are standard `calx.toml` packages using real Calx features already built in the compiler (`@attribute`, `std.meta`, `std.toml`, `std.nbt`, `std.mail`, closures, `dyn`, interfaces, generics). Explicit context views (`RegionCtx`, `GlobalCtx`, `WorldgenCtx`, `NetCtx`, `StorageCtx`) replace the Phase 0 `region { }` / `global { }` magic blocks.
5. **Determinism and safety.** Region scoping, per-plugin deterministic RNG streams, tick-captured wall-clock time (`server.now()`), barrier-ordered messaging, recorded async I/O, and recorded clock verdicts on plugin calls keep `--replay` and multi-region lockstep determinism intact (D21, D44, D50, D2311). Runaways and panics in either runtime are isolated without breaking the tick (D25).

## 2. Prerequisite foundation: parallel simulation (Milestone 0)

Finish parallel simulation before wiring plugin hooks into core so the host API is built directly on the real `Region` / `Global` / `std.mail` boundary rather than retrofitted over a single-threaded tick loop.

### 2.1 Parallel lockstep regions (`CAL-101` + `CAL-898` layout fix)

- **Simulation-distance merging:** `src/server/layout.calx` merges players by simulation footprint plus `MERGE_DISTANCE` (9 chunks, D53) rather than view distance, so view-32 players far apart split into independent regions (CAL-898).
- **Region ownership:** Each region owns its chunks' contents (blocks, block entities, scheduled ticks), entities, and players. `Level` coordinates chunk loading, generation, lighting, and unloading at the barrier (CAL-101).
- **Tick phases (D50):**
  1. Cut tick inputs (packets, chunk/entity/light completions, async plugin I/O completions, tick wall clock).
  2. **Packet phase** (`parallel for` over regions): deliver barrier mail, handle region-local packets and commands, escalate cross-region commands.
  3. **Global phase** (single thread, full world access): escalated commands, datapack functions, world clocks/weather/border/sleeping, plugin `global` timers and mail.
  4. **World phase** (`parallel for` over regions): scheduled ticks, chunks, block events, entities, block entities, plugin region ticks and tasks.
  5. **Barrier** (single thread): console/RCON commands, cross-region handoffs, region split/merge, `std.mail` routing (ascending sender ID, then send order), fan-out packets, saves/journal, flush.
- **Lent state (D52):** Random sequences, entity ID blocks, local mob caps, maps, scores, and custom spawners behave identically to vanilla in single-region runs and split deterministically in multi-region runs.

### 2.2 Deterministic intra-region parallelism (`CAL-1561`)

When many players share one region (a crowded spawn hub or `simulation-distance=32`), two layers of deterministic parallelism scale single regions across cores (CAL-1561, building on CAL-1556 and CAL-898):

- **Level 1 (100% vanilla parity):**
  - Off-thread entity NBT decode on IO/worker threads and incremental entity-ticking / kept-light chunk sets (`CAL-898`).
  - Parallel read-only `parallel for` pre-passes with deterministic apply in entity/chunk order: mob pathfinding (A* on read-only chunk snapshots), mob AI sensors / nearest-entity / line-of-sight scans into per-mob buffers, and entity visibility / tracking diffs.
- **Level 2 (opt-in / high-load multi-core mode):**
  - 3x3 colored checkerboard chunk ticking (matching D29's non-overlapping color classes) and disjoint entity-island parallel ticking inside large single regions, with deterministic outbox merging at cell boundaries and lockstep 1-thread vs. N-thread verification.
- Plugin Mob AI providers expose a matching two-phase `sense` (parallel read-only) + `act` (mutating) contract so custom AI plugins automatically scale inside crowded regions.

## 3. Calx compiler and runtime prerequisites (Milestone 1)

Tracked as Calx tasks (`CLX-n`). Quarry (CLX-75, package registry for stones) stays in Phase 9: Calx's existing `calx.toml` + `calx.lock` `path` and pinned `git` dependencies cover the SDK and third-party plugins through Phase 7.

1. **Stable C-ABI shared library / `--plugin` build mode (CLX-390, CLX-620):**
   - Unlike `calx build --lib` (D123, which shares the host's internal runtime table and rejects plugins built with a different `calx` version), `calx build --plugin` (built on `--cdylib`) emits a standalone shared library exporting C-ABI symbols against the versioned `calcite_v1` host table.
   - Delivers real D35 semver stability across different Calx compiler and Calcite server builds.
   - Enforces `--safe-only` by default: forbids `unsafe` and `extern` outside blessed `calcite` SDK ABI glue modules, and stamps `trusted_required: bool` into the exported plugin descriptor. Calcite checks this flag after opening the library. Opening can run constructors, so strict mode requires `trusted-plugins` before descriptor inspection (D15, D23, D2278, D2502).
2. **Per-plugin isolated heap and zero-leak panic isolation (CLX-74):**
   - Every handler call into a native Calx plugin, global ones such as `on_load`, commands and events included, runs in the plugin's own heap, which is reset when the call returns (D2278). Its heap on the profiler's screens is the most a call has held, its worldgen stages' scratch heaps included (D2348). A panic or running out of fuel frees what that call allocated. Disable or unload frees the heap itself. Reaching the fault limit disables the plugin, though a plugin with terrain batches in flight is disabled only once they settle.
   - The only plugin-local values that `--safe-only` Calx handlers retain between calls are the registration handles set during `on_load`. Calx has no globals, so a native plugin keeps any other state between calls in host-owned data (D36). Storage providers get a writer instance whose memory lasts between calls (D2281, CAL-1716).
   - Global calls into a Wasmtime plugin run in one instance, whose linear memory lasts between calls, so a C or Rust guest's statics persist. A trap poisons that instance, a timeout's or a panic's included, and the plugin's next call gets a new one from the same module, with the load's registration slots and without another `on_load` (D2612), unless the plugin asks for `hold_tick`: then it refuses every later call. A negative `on_call` status or a call that returns normally over its time budget counts as a fault without replacing the instance. A fresh load creates a new store. Hot reload switches to the new version's store after the old instance unloads, or goes back to the old instance if the new version's `on_load` fails. Terrain stages take a separate store from the plugin's `WasmStores` pool and return it for reuse unless it was poisoned.
   - `std.registration.set(index, handle)` assigns an integer handle once during `on_load` (indices 0 to 255). After a successful load, `std.registration.get(index)` reads the frozen value in callbacks and `on_unload`. Reload starts with empty slots. Wasmtime workers share the loaded instance's slots, not its linear memory.
   - Native host callbacks allocate on the host heap and spend the plugin's live fuel. Rebuild older metered plugins if the runtime reports that they lack metered host callbacks.
   - Panics unwind via `setjmp`/`longjmp` to the host dispatch trampoline (extending `std.panic.isolate`), recording a full Calx stack trace + context frames, freeing 100% of the plugin's heap, and leaving the host and tick untouched.
3. **Compiler-inserted tick budgets (CLX-6):**
   - In `--plugin` builds, the compiler emits a cheap fuel decrement check at loop back-edges and recursion entries (`if (--*cx_fuel <= 0) cx_budget_exceeded()`), trapping through the same isolation path as a panic (G7.3).
4. **WebAssembly target (CLX-7):**
   - `calx build --target wasm32` compiles Calx's emitted C with `clang --target=wasm32` and `wasm-ld` against a minimal freestanding wasm32 runtime over linear memory, exporting/importing the exact same `calcite_v1` ABI so one Calx source compiles to both native and `.wasm`.

## 4. Single-source `calcite_v1` ABI and codegen (`P7.1`, `CAL-1562`)

### 4.1 Two-layer contract

1. **Layer 1: Stable flat ABI (`calcite_v1`).**
   - Plain C/WASM-identical types only: integers (`i32`/`i64`/`u32`/`u64`), floats (`f32`/`f64`), opaque 64-bit generational handles, invocation context token (`u64`), and `(ptr, len)` UTF-8/byte slices into linear/plugin memory or host scratch buffers.
   - Native plugins receive a `CalciteHostV1*` table at `calcite_v1_bind`, which the SDK's native shim keeps and calls through; WASM plugins import the same functions from module `calcite_v1`. Either way the SDK's Calx calls the same `calcite_v1_<name>` C functions, so one source builds both ways (D2275).
   - Every host call carries the active context token so the host validates region/phase scope, checks granted capabilities, records profiler time, and enforces budgets identically for native and WASM.
   - **Semver stability (D35):** Minor versions only append functions and advertise feature bits via `host.has(feature)`. Major version mismatches are refused at load with a clear diagnostic.
   - **Semantic vs. protocol-pinned API split:**
     - **Version-resilient semantic API:** plugins resolve blocks, items, entities, biomes, sounds, and particles by namespaced `Identifier` at load into runtime handles (never baking raw vanilla numeric IDs into compiled binaries). High-level virtual/packet-display APIs (fake blocks, fake entities/displays, holograms, scoreboards, boss bars, tab lists, dialogs, virtual chest GUIs) also live here. Plugins using only the semantic layer survive Minecraft drops (e.g. 26.4 -> 26.5) without recompiling.
     - **Protocol-pinned raw packet API:** plugins inspecting or synthesizing raw packets (`NetCtx`) declare their supported `protocol` version(s) in `plugin.toml` so Calcite catches protocol mismatches cleanly at load and during `/upgrade`.
2. **Layer 2: Ergonomic `calcite` SDK (`plugins/sdk/`, `CAL-1564`).**
   - Compiled into the plugin on top of `calcite_v1` using today's Calx and `@attribute` codegen (`calcite.attrs`) for `@plugin`, `@config`, `@permission`, `@save`, `@session`, `@message`, `@command`, `@on`, `@override`, `@item`, `@entity`, `@block`, `@export_service`, `@export_fn`, and `@event`, plus `@nbt`, `@service_fn`, `@every`, `@task`, `@io` and `@migrate`, and the field attributes `@was` and `@derived`. The code they generate builds on `calcite.kit`, the SDK's hand-written runtime.
   - Attributes can't keep state between declarations, so each attributed declaration is a part (a function's part is a struct named after it in UpperCamelCase), and the `@plugin` struct lists them as fields: its generated `calcite_v1_on_load` registers each part in field order, and `calcite_v1_on_call` hands each call to the part it's for. An `@export_fn`'s part is a field of its `@export_service` struct instead, which hands each call of the service to the part whose `@service_fn` index it names, and a `@service_fn` struct is no part.

### 4.2 Single-source generator

One machine-readable API definition, `plugins/api/v1/calcite_v1.toml`, drives a Calx code generator, `calx tools/gen_plugin_abi.calx` (`--check` fails on drift), outputting (D2275):
- Host-side validation and dispatch (`src/plugin/abi_v1.calx`): `check_call` checks each call's context token, scope, load phase, feature and capability identically for native and WASM plugins, and `dispatch` decodes its flat arguments from the plugin's memory into the `HostV1` interface the host implements.
- Wasmtime linker tables (`src/plugin/wasm_v1.calx`): each `calcite_v1` import's name and value types, and the exports the host looks up.
- The native Calx SDK (`plugins/sdk/`): `calcite.abi`, the only module with `unsafe` and `extern`, which a plugin blesses with `allow_unsafe_modules = ["calcite.abi"]`; `calcite`, a context type per scope whose methods are only the functions that scope may call, so a wrong-scope call doesn't compile; `event_scopes.calx`, the scopes each event is fired in, which `@on` checks a handler's context against (D2544); and `include/calcite_v1.h` with `native/calcite_v1_native.c` for native plugins and plugins written in other languages.
- Reference documentation (`docs/plugins/api/`). A schema item without a doc comment fails the generator (D41).

### 4.3 Example plugin in today's Calx

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, command, config, migrate, on, permission, plugin, save, session}
import calcite.kit.{Event, Place, Source, Text, tell}
import std.nbt.{Tag}

@plugin(id: "homes", name: "Homes", version: "0.1.0", api: "1.0")
pub struct HomesPlugin {
    config: Config
    use_homes: UseHomes
    data: HomesData
    pending: PendingTeleport
    sethome: Sethome
    on_move: OnMove
}

@config
pub struct Config {
    /// How many homes a player may set.
    pub max_homes: i32 = 3
    pub warmup_ticks: i32 = 60
    pub cancel_on_move: bool = true
}

@permission("homes.use")
pub struct UseHomes {}

@save(per: Owner.Player, version: 2, migrator: "migrate_homes")
pub struct HomesData {
    @was("places")
    pub homes: SortedMap<String, Place> = SortedMap<String, Place>()
}

@migrate
fn migrate_homes(from: i32, m: mut LinkedMap<String, Tag>) ! String {
    if from < 2 {
        _ = m.remove(String("obsolete_cache"))
    }
}

@session(per: Owner.Player)
pub struct PendingTeleport {
    pub ticks_left: i32 = 0
}

@command("sethome", requires: "homes.use")
pub fn sethome(ctx: RegionCtx, src: Source, name: String = "home") ! Text {
    let p = src.player() else fail Text.parse(String("<red>Only players have homes."))
    let cfg = try Config.get(ctx)
    var data = try HomesData.of(ctx, p)
    if data.homes.len() >= (usize.try_from(cfg.max_homes) ?? 0) and not data.homes.contains(name) {
        fail Text.parse("<red>You already have {cfg.max_homes} homes.")
    }
    data.homes.insert(name.copy(), Place())
    try data.put(ctx, p)
    try tell(ctx, p, Text.parse("<green>Home <white>{name}</white> set."))
}

@on("player_move_block")
pub fn on_move(ctx: RegionCtx, e: Event) ! AbiError {
    let p = e.player("player") else return
    if not (try Config.get(ctx)).cancel_on_move {
        return
    }
    var pending = try PendingTeleport.of(ctx, p)
    if pending.ticks_left > 0 {
        pending.ticks_left = 0
        try pending.put(ctx, p)
        try tell(ctx, p, Text.parse(String("<red>Teleport cancelled because you moved.")))
    }
}
```

Handlers for one event can use different priorities. The SDK subscribes once per priority and runs matching handlers in field order. For a single priority the callback target remains the event ID. For multiple priorities the high 32 bits hold the priority plus one and the low 32 bits hold the event ID.

## 5. Four-tier extensibility surface

### Tier 1: Bitmask-gated typed events (`CAL-1566`)

Priorities: `early`, `normal`, `late`, `observe` (cannot mutate/cancel). Within each priority, plugins execute in deterministic dependency-DAG then lexicographical plugin-ID order. Cancelled events stay cancelled unless explicitly uncancelled by a later non-observe handler.

- **Connection, auth, and config:** status ping (MOTD, icon, player sample, version), login start, pre-auth, configuration phase (resource packs, server links, cookies, brand, dialogs), join, quit, kick, transfer, hot-restart adopt.
- **Player:** move block, move fine (opt-in), teleport, portal, dimension change, respawn, signed chat (cancel or vanilla filter mask, D45), command preprocess, tab complete, swing, interact block/entity/air, block break/place, dig start/abort, drop/pickup item, inventory click/drag/swap/hotbar, container open/close, craft/anvil/enchant/grindstone/smithing/stonecutter/loom/trade, item consume/use/damage/break, sleep/wake, sneak/sprint/swim/glide, gamemode, XP/level, advancement, recipe unlock, sign/book edit, fishing, mount/dismount, resource pack status, custom click action.
- **Entity and combat:** spawn (with reason), despawn, death (drops, XP, player_kill, weapon snapshot), damage (pre-armor, post-armor, final, knockback, source), heal, status effect apply/expire, projectile launch/hit, explosion prime/detonate (block and entity lists), tame/breed/grow, target acquire, leash/unleash, shear, convert, pickup/equip.
- **World, blocks, and server:** neighbor/physics update, fluid flow, redstone signal change, piston extend/retract, dispenser, hopper transfer, furnace/brewing, block form/spread/fade/grow/decay/fire, game event / sculk vibration, chunk load/unload/populate/save, weather/lightning, raid trigger/wave/end, dragon fight phase, world border change, tick start/end (global and region), datapack `/reload`, plugin lifecycle, autosave, shutdown.

### Tier 2: Replaceable game system providers and modded-client registries

**Conflict rule:** Composable overrides chain via `call_next()` / `call_vanilla()` in priority + dependency-DAG order. Exclusive replacements (e.g. two plugins claiming full chunk generation for `minecraft:overworld` or full AI replacement for `minecraft:zombie`) select a priority/load-order winner (overridable via `plugins/overrides.toml`) and emit a **loud warning in both logs/console and in-game chat for OPs**.

1. **Extensible dynamic registries and modded-client protocol layer (`CAL-1565`):**
   - Enables full server-side ports of mods like Create so stock Fabric or NeoForge modded clients can join and play, with zero overhead on vanilla servers (`if id < VANILLA_COUNT { vanilla_table[id] } else { plugin_registries.get(id) }`).
   - Append-only custom registries registered at startup before world load:
     - **Custom Blocks** (namespaced ID, properties generating contiguous mixed-radix `BlockState` IDs, collision/outline `VoxelShape`s, light emission/opacity, hardness, sounds, redstone, neighbor/tick/interact/break callbacks).
     - **Custom Items** and **Custom DataComponentTypes** (wire + NBT codecs).
     - **Custom BlockEntity types** (per-tick ticking + `ClientboundBlockEntityData` sync).
     - **Custom Entity types** (hitboxes, tracking rules, custom `SynchedEntityData` layouts, physics/collision/interact callbacks).
     - **Custom Fluids, Menus/Screens (`ClientboundOpenScreen`), Particles, Sounds, Recipe Types/Serializers, Command Argument Types, Mob Effects, and Enchantment Effects.**
     - Standard Anvil persistence using string namespaced IDs in chunk palettes and entity/block-entity NBT.
   - **Modloader negotiation (`NetCtx`):** Handshake inspection/override (compatible with Velocity forwarding), custom **Configuration Tasks** (send `ClientboundCustomPayload`, await `ServerboundCustomPayload` before finishing Configuration for mod detection, version gating, and registry sync), arbitrary `minecraft:register` / custom payload channels in Login/Configuration/Play, and per-connection/server-wide registry ID remapping. First-party `fabric-compat` and `neoforge-compat` plugins build directly on this layer.
   - **Where it lives:**
     - `src/plugin/registries.calx` holds every custom entry, numbered after its vanilla registry's size, with each registry's definition keys. Once frozen, a custom block's states are appended to the state codec (`StateCodec.with_blocks`), the heightmaps' table (`BlockStates.with_states`) and the world's block facts (`Facts.with_blocks`), one row per state, so vanilla and custom states are read through the same tables with no extra branch. A custom block takes its behavior classes from a vanilla `template` block, with its own light, opacity, shapes, signals and flags in place of the template's.
     - A block's states are numbered when its properties are given, in its definition or by `block_states_register` before the next block is registered, so each block's states stay contiguous and in block ID order.
     - `src/plugin/net_hooks.calx` holds channels, configuration tasks, packet interceptions and remap tables. The loader implements `NetPlugins`, and a plugin's host calls during an invocation are collected in `NetActions`, which the hooks apply after the call returns. `server.network` asks the hooks only when `NetHooks.active()` is true, and plugin tasks run as one configuration task after `synchronize_registries`.
2. **Worldgen and Dynamic Worlds provider (`CAL-1567`):**
   - Exclusive generation claims use a namespaced dimension ID, `*` or an empty target (all dimensions). A plugin's explicit claim supplies its priority instead of its wildcard for that dimension. Highest priority wins, then earliest dependency load order, with plugin IDs breaking ties among ready plugins.
   - In `plugins/overrides.toml`, a dimension pin takes precedence over a wildcard pin. Only a plugin claiming all dimensions can be pinned as the wildcard. Invalid pins produce a warning and fall back to the next applicable rule. Disabling a provider reselects for subsequent calls, without retrying the failed stage.

     ```toml
     [worldgen]
     "*" = "terrain"
     "minecraft:overworld" = "alpine"
     ```

   - Full custom chunk generator per dimension or wrap/replace individual chunk stages (`structure_starts`, `biomes`, `terrain`, `surface_and_carvers`, `features`, `initial_mobs`). Spawn position and structure lookup are replace-only.
   - Bulk chunk-section ABI: flat `u32` block-state and biome buffers, heightmaps, block-entity NBT lists, and entity spawn lists cross the ABI once per chunk stage.
   - Worker-thread-safe stateless plugin instances (native scratch heap or Wasmtime `Store` pool), deterministically seeded per `(world_seed, plugin_id, chunk_x, chunk_z, stage)`, supporting custom noise/density/biome sources, custom structures + `/locate`, and `/pregen`.
   - Runtime dynamic worlds: create/load/unload custom worlds and dimensions with custom generators and custom or ephemeral in-memory chunk storage backends.
   - Scope (`P7.13c`): generation and the dynamic world lifecycle. A dynamic world names its storage in `world_create`'s `storage` setting; what a storage backend must do is item 5, `P7.13f`.
3. **Mob AI, Pathfinding, Combat, Physics, and Gameplay Mechanics providers (`CAL-1568`):**
   - Full AI replacement (`@override(MobAi, ...)`) OR goal/sensor/brain injection/removal; two-phase `sense` (read-only parallelizable) + `act` (mutating) contract; custom pathfinder / node-evaluator cost overrides; custom natural and special spawner providers.
   - Custom combat/damage/armor/enchantment/knockback/sweep/shield/invulnerability formulas; custom entity/gravity/fluid/projectile physics; custom block/redstone/fluid/random-tick/explosion/loot/recipe/enchanting/anvil/villager-trade providers.
   - Mob AI replace (`D2288`): a `mob_ai` provider replaces the goals of the mob types it claims. `sense` runs in order before the entity turns and `act` at the start of each claimed mob's turn, on the tick thread, except as `D2507` runs `sense` ahead.
   - Mob AI `sense` on workers (`D2507`): a plugin on Wasmtime or built from source in the sandbox runs its `sense` calls ahead on workers once the mob view is frozen, each with no services, a fuel limit and, live, a stop by the tick budget at its host calls, and each mob's turn takes what its call came to where the call's clock lets it run, or runs it again. A prebuilt native library's `sense` stays on the tick thread, and so does a Wasmtime plugin's while a fault has left its instance unusable.
   - Mob AI combat orders (`D2294`): `act` also sets its mob's target and orders melee hits, applied where its goals would run, and damages, heals and gives or takes effects on its own mob as the call returns.
   - Mob goals (`D2330`): at load a plugin removes a goal-driven mob type's goals by name, moves them to another priority, or adds goals of its own that its `mob_ai` provider answers through `goal` ops. Removals and moves are kept as undoable edits on the type's goals, so a disabled plugin's edits come off between ticks, and a reloaded plugin's new version makes its own in their place. A type with a goal of a plugin's own has its turns on the tick thread, never on workers.
   - Mob AI wraps (`D2357`): a `mob_ai` claim without `replace` wraps its type. Each tick a type's claims run as a chain, the wraps by priority and then load order, then the replacement, then vanilla, and each layer hands its `sense` or `act` on at most once with `provider_call_next` or `provider_call_vanilla`. Vanilla's `act` puts a goals marker among the mob's orders: orders before it apply before the goals run and orders after it after them, and a chain that never reaches vanilla runs no goals. A layer is lent through the services' frame, clock and depth limit, as a service is, but pays for its time from its own tick budget, not its caller's.
   - Brain mobs (`D2506`): a `mob_ai` claim can also replace or wrap a Brain mob's Brain tick, and `brain_sensor_edit` and `brain_behavior_edit` remove or reorder a type's native sensors and behaviors at load. Sensors and behaviors of a plugin's own aren't offered.
   - Path costs (`D2358`): at load a plugin sets a mob type's malus for a path type, or a block state's path type, the same for every mob. A malus is a pin over the maluses vanilla's code keeps writing, and the path types a layer over vanilla's table, so a disabled plugin's edits come off between ticks by dropping them, and a reloaded plugin's new version makes its own in their place. No search calls a plugin, so searches stay on workers and can be found ahead. Replacing the search itself is the `pathfinding` provider's job.
4. **Network, Virtual Objects, Auth, Vanilla-Client Archetypes, and Inter-Plugin Services (`CAL-1569`):**
   - Protocol-pinned raw packet intercept/modify/cancel/synthesize across all states; Login/Auth provider (compatible with Velocity forwarding, enabling Floodgate/Bedrock or custom auth).
   - Version-resilient virtual/packet-only API (per-player fake blocks, fake entities/displays, holograms, scoreboards, boss bars, tab lists, dialogs, cameras, particles, sounds, world borders).
   - Web pages (`D2655`): `web_route` sends requests under a path on the game's port to a program on the same machine, off the tick, and `web_url` gives a player's address for one.
   - Vanilla-client custom content SDK: `@item` (full 26.4 data components + `custom_data` tag), `@entity` custom mob archetypes, `@block` custom block archetypes + `assets/` resource-pack merge hook, virtual container GUIs, and Dialog builders.
   - Permissions (`@permission` + region-cached `PermissionProvider`) and host-routed `@export_service` / `@export_fn` + plugin-defined `@event` working seamlessly across Native <-> Native, Native <-> WASM, and WASM <-> WASM.
   - Plugin events (`D2347`): `@event` defines an event at load, its fields read-only unless `@mutable`, and `@on("plugin:event")` looks it up and subscribes. `fire` runs the subscribers through the service router before it returns, each as a service call in the same 4-deep chain, by priority then load order, and gives back whether it ended cancelled and the final fields. An event keeps its ID and subscribers across the definer's live reloads, and a reload that drops a field or changes a field's type or mutability is refused.
   - Typed services: `@service_fn` declares a function of a service as a struct of its arguments, with the service, version, index and answer type, and the exporter and each caller keep a copy. The arguments cross as one NBT compound keyed by field name and the answer as one NBT tag, so an unknown field is ignored and a missing one takes its default, and `lookup` asks for the declaration's major version: within a major, fields with defaults and new indices can be added both ways. Typed services take release versions only, since `^{major}` finds no prerelease. A typed call is a plain `service_call` underneath, so the host is unchanged.
5. **World storage providers (`P7.13f`, CAL-1715, `D2280`):** full contract in [World Storage Provider Contract](STORAGE.md). A plugin offers storage with `storage_claim`, and a dynamic world selects it by name in `world_create`. The older `chunk_storage` ops aren't routed: `provider_claim` returns `unsupported` for them.
   - **Kept from 1.0:** the `chunk_storage` provider's whole-NBT `load`, `save` and `flush` stay valid with no new required arguments. Everything else is an opt-in addition the host offers under D35. Anvil stays the default and unchanged.
   - **P0, required for Phase 7 (CAL-1716):** a negotiated dedicated off-tick storage context with an open, operate, drain and close lifecycle; records keyed by stable world, dimension, kind (chunk, entities, POI) and coordinates, tombstones included; explicit per-world selection pinned by provider ID and format, with no silent fallback, regeneration or failover; per-key order, read-your-writes and revision checks; absent, corrupt, transient and permanent results kept apart; durable flushes fenced with the rescue journal; one writer across unload, reload and hot restart.
   - **P1, required for Phase 7 (CAL-1717):** negotiated lossless section loads and delta saves (final 4,096-cell and proto 64-cell biomes, namespaced palettes, light, ticks, block entities, heightmaps, structures, status and opaque fields), metadata-only edits and clear masks, base and new revisions with a full-snapshot path, and no whole-chunk NBT on the delta path; scoped random and vectored I/O through handles closed at drain, with bounded queues, batches, request and byte limits, cancellation and per-key order. No promise of memory mapping. Native and WASM share all semantics.
   - **Gate:** G7.9 covers P0 and P1 together: Anvil parity, crash recovery, native and WASM, no silent fallback, and a single-block save that builds no whole-chunk NBT, journal included.
   - **After the gate:** verified Anvil conversion, maintenance and profiling (CAL-1718) come before recommending a provider for production; consistent snapshots and copy-on-write clones (CAL-1719) are optional. Neither is part of a gate.

### Tier 3: Deterministic async I/O, persistence, and scheduling (`CAL-1564`)

- **Deterministic async I/O:** off-tick workers for HTTP/HTTPS, WebSockets (`std.http.websocket`), files under `plugins/<id>/files/`, per-plugin SQLite (`std.sqlite`), and capability-gated TCP/UDP. Completions enter the tick as recorded inputs in `server.link` for deterministic `--replay` (D21).
- **Persistent and session data (D36):** host-owned NBT blobs keyed by player UUID, entity UUID, chunk pos, world, or global instance in `plugins-data/` beside the world, flushed atomically with world saves and into the rescue journal (`storage/rescue.calx`), with `@was` and `@migrate` evolution.
- **Offline player records (D2474):** with `persistence`, global calls can read or write their own saved player records by UUID (ABI 172 and 173). The host settles that plugin's earlier accepted regional writes for the UUID first. A successful UUID write shares the ordinary record a later join or online callback reads. An unknown UUID reads as absent and can be used as a key for imports without creating a player profile or session. Replay uses the recorded file input, not the filesystem.
- **Scheduling and messaging:** region-bound delayed/repeating tasks on players/entities/chunks (follow owner across regions); global `@every` timers; deterministic `std.mail` messages (`offline: keep`, `region_at(load: true|false)`).

- **The server scope (CAL-2839):** a plugin granted `whole_world` (ABI 1.20) has its events, commands, tasks, messages, async results, dialogs, callbacks and RPC methods in the `server` scope in place of the region or global one, for code written for a server with one thread. Forcing the server onto one region isn't needed, for these reasons:
  - **When they run.** Where any plugin's do: as a packet, command or event comes, tasks and messages in the global and world phases, and console commands at the barrier. All of that is on the server's thread. Regions run on workers only inside a wave the server's thread starts and waits for (`run_mob_turns`, `run_spawn_turns`, `tick_regional_weather`), and no plugin call is made inside one, so while a call runs no worker holds a block, an entity or a player. A wave's workers get views of the level (`mob_view`, `spawn_view`, `start_weather_loan`), and the fields through which a level calls plugins (`plugin_goals`, `plugin_combat`, `plugin_physics`, `plugin_paths`, `rule_calls`) are always empty there. The one loop that runs plugins' code on workers is `sense_ahead`, whose `mob_ai` calls run in the region scope in stores of their own, and which are run again in their turn if they ask for a service.
  - **What stays parallel.** The waves run as before with such a plugin loaded. `entity_damage` and `entity_heal` are asked about in the middle of a turn, on the server's thread, where a server ticks all of a level's mobs in one pass (D2568). A plugin that listens to either takes no parallel work from a server. Only tests split those turns by region, and with such a plugin loaded they lend no mob to a worker (D2564).
  - **In the middle of a turn.** A handler of those two reads the other levels as any call does. Of the mob's own level it reads what's there at that moment, with the mob itself and what hit it, which are out of their list then (`TurnEntities`, `LentEntities.striker`). No chunk can load there, so `chunk_load` returns 0.
  - **Reads.** The levels, entities, player directory, inventories and borders are lent to every call while one such plugin is enabled. A call reads through what it staged and what the calls before it left waiting: `Bindings.placed` for blocks, `after_orders` for entities, and the call's own copy of the directory for players.
  - **Writes.** They're staged as any call's are and dropped if it fails. Blocks and entity orders go to their level's queue as the call's step ends. A move goes through the barrier's handoff, which waits for the chunks it arrives in, and calls until then see the player there (`waiting_moves`). An order for an entity in another owner's turn waits for the barrier's mail.
  - **Determinism.** A call's place in the tick, its random stream, its clock verdicts and its fuel are those of any call, so a replay and any number of workers give the same calls. `player_has_played` asks the disk once for a player, and `world_uuid` reads a world's `uid.dat` once; both answers are kept with the recorded player files. A replay takes a chunk pass and the data folder's answers from the log. `calx rig/lockstep.calx --whole-world` checks it.
  - **Loading a chunk at once.** `chunk_load` runs a chunk pass in the middle of the call (`plugin_chunk_load`). The host is busy with that call, so what the pass finds for plugins waits: `late_loads` for the chunk events, the terrain providers' reports, whose settling can disable the calling plugin, and any call a claim would make, which gets vanilla's rules. The new chunk's animals take entity IDs and seeds, so the call's `EntityDraws` are given back before the pass and lent anew after, in the host's copy too, which is what a call that then faults gives back. The pass ends at what's left of the tick's `TICK_WAIT_NS`.
  - **Who's let in.** `check_call` takes the scope only from the token, so a plugin without the capability can't reach these calls. A service or plugin event such a plugin calls runs in the region it's called for, or the global scope, never in this one.
- **Plugins that may be slow (CAL-2839):** a converted Paper plugin saves its whole file on each command, so with a few hundred saved homes one call runs past any budget a tick has room for. On Paper that's lag. Here such a plugin's WASM instance refuses every later call once it's stopped (D2612), so the plugin would be lost. `hold_tick` gives it `isolation.HOLD_TICK_MS` in a tick, as a load has, with `HOLD_FUEL` times the usual fuel so that its time runs out first on a fast machine. The tick's deadline doesn't stop it. It's a capability and not a manifest flag, so the operator grants, denies and sees it as any other. The limits stay under the hang restart together: 5 s of CPU time, half as long again of wall time, and the `TICK_WAIT_NS` (15 s) a tick may wait for all plugins' files and for the chunks `chunk_load` waits for, against 25 s. After `HOLD_START_NS` (1 s) of a tick none of these plugins starts another call in it, which can skip a call but never cuts one short for what another plugin took. `hold_tick_ms`, `hold_start_ns` and `tick_wait_ns` lower the three where `crash-hang-seconds` is lower, so together they're at most 94% of it. They count from one time the hang guard hears from the server to the next (`PluginHost.tick_heard`), not from tick to tick, as RCON's commands run between ticks. What each call was given is on the clock tape as for any call, so a replay gives the same.
- **Destination terrain (D2503):** `terrain_block_get` and `terrain_top_y` inspect one position or column at a time in any published world's full chunks, on the server thread. They return `pending` until full and leave ordinary region reads and writes unchanged. With `world_write`, `terrain_request` stages a loading-only ticket for one chunk after a successful callback. Duplicate requests share a ticket; at most `plugin-terrain-tickets` (16 by default) are staged or active server-wide. Tickets are applied at the next tick and removed `plugin-terrain-ready-ticks` (100 by default) later, without moving players or keeping the dimension simulating. Replay uses the existing chunk input stream and commits requests in call order.

### Tier 4: `.calcite` bundle format, capabilities, dev source compilation, and safety budgets (`CAL-1563`)

See [Packaging a native plugin](packaging.md) for commands to create and inspect a bundle.

- **Bundle format (`.calcite`):** standard ZIP archive containing:
  ```text
  myplugin.calcite
  ├── plugin.toml              # id, version, api_version, mc/protocol, deps, capabilities, update source
  ├── native/
  │   ├── linux-x64.so
  │   ├── linux-arm64.so
  │   ├── windows-x64.dll
  │   ├── windows-arm64.dll
  │   └── macos-arm64.dylib
  ├── plugin.wasm              # optional universal WASM binary (fallback, or WASM-only plugin)
  ├── src/                     # optional .calx source + calx.toml (dev / source-compiled mode)
  ├── data/                    # optional Minecraft data pack
  └── assets/                  # optional resource pack entries
  ```
  `calcite --pack-plugin FOLDER` writes one. Every entry name is ASCII letters, digits, `.`, `_` and `-` between `/`, with no Windows device name and no two names equal when case is ignored, so a bundle unpacks to the same files on every system ([accepted form and names](packaging.md#accepted-form-and-names)).
- **Dev builds:** `compile-source-plugins` (off by default) or `--dev` enables compilation, not trust. `trusted-source-plugins` permits local `--plugin --safe-only` builds and verified cache hits for listed IDs, without extra host capabilities. This is not a sandbox: Calx still permits standard library file and process access. Full `trusted-plugins` trust permits `--allow-unsafe` builds; it is required for prebuilt libraries only when `require-trusted-plugins=true` (D2502).
- **Capabilities and default budgets (all configurable in `calcite.properties` / `plugins/capabilities.toml`):**
  - Tick handler budget: **10 ms** default per plugin per tick.
  - Worldgen chunk-stage budget: **500 ms** default per chunk stage.
  - Memory cap (`plugin-heap-mb`, or `heap-mb` for one plugin in `plugins/capabilities.toml`): **256 MiB** default, for a native plugin's heap or the linear memory of each of a WASM plugin's instances (its global one and each worker's). A plugin with `hold_tick` has 512 where the operator left both as they are. `plugin_limits` tells a plugin its cap and how much stack a call may use. Wasmtime sets that for the whole engine, 2 MiB (`WASM_STACK`). Calls nest five deep on the server's 8 MiB, so `may_lend` refuses one once those before it have used `NESTED_STACK`.
  - Fault auto-disable threshold (`plugin-fault-limit`, or `fault-limit` for one plugin in `plugins/capabilities.toml`; 0 for never): **5 panics or budget timeouts in 60 seconds** disables the plugin cleanly, writes `crash-reports/plugin-<time>-<id>.txt`, frees its heap, and broadcasts a **loud alert to terminal, logs, and in-game chat for OPs**.

## 6. Wasmtime runtime (`P7.10`, `CAL-1571`)

- **Option B sidecar linkage:** ship `libwasmtime.so` / `.dll` / `.dylib` (Apache 2.0, notice in `THIRD_PARTY.txt`) beside `calcite` in release archives for all 5 platforms (`linux-x64`, `linux-arm64`, `windows-x64`, `windows-arm64`, `macos-arm64`) and load lazily via `std.c.CLibrary` only when a `.wasm` plugin loads. Zero core link-time impact, zero idle RAM/bloat for native-only or vanilla servers, offline-ready out of the box. Dev builds without a sidecar can fall back to a SHA-256-verified cached copy in `cache/`.
- Per-worker-thread `Store` + `Instance` pools for stateless region and worldgen worker dispatches, plus one dedicated `Store` per plugin global instance.
- Fuel/epoch interruption for budgets, linear memory limits, capability gating, hot reload, and Native <-> WASM inter-plugin calls.
- **As built (CAL-1571):**
  - `src/plugin/wasm_sidecar.calx` pins Wasmtime 48.0.11 (LTS): each target's release asset and the library inside it by SHA-256. `tools/wasmtime_sidecar.calx` holds the same pins and packs the library into the nightly archives, and `test.plugin_wasm` checks the two agree. The runtime opens, in order, the configured library, `CALCITE_WASMTIME`, the library beside `calcite`, and, only when its configuration allows downloads, the pinned build kept in `cache/`.
  - `src/plugin/wasm_capi.calx` binds the C API through `std.c.CLibrary` alone, so nothing links against Wasmtime. Signal-based traps are off, so Wasmtime installs no `SIGSEGV` handler beside the crash guard's.
  - `src/plugin/wasm.calx`: `WasmRuntime.load(id, bytes, granted, limits)` takes a standalone `.wasm` or a `.calcite` bundle's `plugin.wasm` and checks `calcite_v1_plugin_abi`'s major version. Every `plugin.wasm_v1` import calls `plugin.abi_v1.dispatch` with its `i32` values zero-extended; an unknown `calcite_v1` import gets a stub returning `STATUS_UNSUPPORTED` (D35); a Calx module's `calx_panic`, `calx_write` and `calx_random` hooks are linked so a panic's message reaches the alert. The runtime checks the plugin's granted capabilities itself before `dispatch`. `take_worker` / `give_worker` hand each worker its own instance per scope, and replace poisoned ones.
  - A call's budget is fuel (deterministic, `fuel_per_ms` per millisecond) and an epoch deadline (a thread advances the epoch each millisecond, checked against a real monotonic deadline in the store's epoch callback). Each store (the global store and each worker store) is capped at one linear memory of `memory_bytes`, one table of up to 100,000 elements, and one instance. Running out of either budget, a trap, a plugin panic, the per-store memory cap, or a panic in the host's own code inside an import (caught with `std.panic.isolate_owned`) ends the call with a `PluginFault`, whose `alert(loc)` is localized, and poisons that instance only. Under `--replay`, a call whose clock verdict the recording holds runs with no epoch deadline, on fuel alone: the fuel it had burned where the clock stopped it, or its budget's otherwise (D2311).
  - The host tick deadline is separate from the plugin budget (D2505). A stop at that deadline discards pending call effects without poisoning the instance or counting as a plugin fault. Replay uses the recorded fuel or host import boundary.
  - Hot reload compiles the new module first, captures what the old global instance's `on_unload` sets with `invocation_output`, and serves it to the new `on_load` through `invocation_input`; if the new `on_load` refuses or faults, the old plugin loads again from the same state.
  - `src/plugin/wasm_bridge.calx`'s `PluginEndpoint` is the entry point both runtimes implement, and `PluginRouter<N>` routes inter-plugin calls by ID to the loader's native type `N` or to WASM plugins. A host lends itself to each call as a `(dyn HostV1)?` slot it gets back.

## 7. Official free plugin directory (`CAL-1574`)

- **Free and open policy:** no paid plugins or paywalls on the official directory (`calcitemc.com` / `plugins.calcitemc.com`).
- **No server-side plugin builds:** authors compile plugins themselves or use the official **Bring-Your-Own-CI (BYO-CI)** reusable GitHub Actions workflow. The directory inspects uploads without executing them.
- **Serving architecture:** only approved releases reach the public index/API, local LRU blob cache and CDN. Immutable content-addressed URLs (`plugins.calcitemc.com/blobs/<sha256>.calcite`) let storage move without breaking links or signatures. Blobs are served with `Cache-Control: private, max-age=31536000, immutable`: clients keep them, but no shared cache answers for the service, so every download reaches the counts (D2444). The API enforces upload size limits, per-account rate limits and storage caps.
- **Trust, static inspection, and BYO-CI provenance:**
  - The directory parses each uploaded archive without executing it and computes its SHA-256. It accepts only an archive in the form `calcite --pack-plugin` writes: every local header, central directory record and end record is rebuilt from the entry's name, method, CRC-32 and sizes and compared byte for byte, so the archive holds only its files' names and data in that framing: no extra field, comment, Zip64 record, gap or other zip tool's framing. The review key is the plugin ID, the release version and that SHA-256, all read from the inspected bundle rather than the uploader's claims. The release version is `plugin.toml`'s semver `version` without build metadata, so `1.0.0+a` and `1.0.0+b` are one release and only the SHA-256 tells their bytes apart. Each new digest is staged as **pending**. Restaging bytes already on file keeps their existing decision, rejection included.
  - Approval comes before signing. Only after an admin approves the exact key does the directory sign the release's public entry and publish it. The Ed25519 signature covers the entry's RFC 8785 canonical form with only `signature.hex` omitted, so it covers the `approval` block's ID, version and SHA-256 along with the rest of the entry, and `signature.key_id` names a separately trusted directory key. `updater.calx` verifies that signature and hashes the downloaded `blobs/<sha256>.calcite` against the signed digest.
  - Upload inspection badges every release as `WASM Sandboxed`, `Safe Native Calx` or `Trusted Native`. A native library's badge is the file's own claim: `Safe Native Calx` means the descriptor head `calx build --plugin --safe-only` writes says the library was built with fuel and needs no trust, which nothing in the file proves. The badge changes nothing at run time. Store approval does not authorize native loading in strict mode. A library that isn't a shared library for its target, or whose head describes a descriptor Calcite's loader refuses, is `Trusted Native` and a problem. A head that can't be read (there twice, cut short, an unknown layout or a flag that isn't 0 or 1) makes the build `Trusted Native` with a note for the reviewer naming the build and the reason; a library with no head gets no note. In an entry's `targets`, a native build's badge must be the one inspection gives it or a weaker one, and `plugin.wasm`'s must be `WASM Sandboxed`, or the entry is refused. The Store shows all available builds. A bundle with a native library and `plugin.wasm` defaults to WASM for unlisted IDs when strict mode is off (D2502).
  - The reusable GitHub Actions workflow, [`publish-plugin.yml`](../../.github/workflows/publish-plugin.yml), runs in the author's own repository, compiles all 5 native platform targets (`linux-x64`, `linux-arm64`, `windows-x64`, `windows-arm64`, `macos-arm64`) + `plugin.wasm` on runners the workflow fixes, packs them with `--pack-plugin`, and submits via **GitHub OIDC Trusted Publishing** (no static API keys) with cryptographic commit/workflow provenance (`Verified CI Build` badge). The badge needs the token to name the official workflow at an allowed ref and a reviewed commit, and a `runner_environment` the directory's `[ci] runners` setting lists, which is empty unless set. CI and manual CLI/web uploads enter the same review queue. Neither the submission route, a badge nor CI provenance counts as approval.
- **Custom indexes:** `update --plugins` takes plugins only from a signed directory: the official one by default, or the one `plugin-directory-url`, `plugin-directory-id` and `plugin-directory-root-keys` in `calcite.properties` name. A private server or a plugin developer runs a directory of their own, under its own ID and root key: a static host serving `keys.json`, signed by that root key, `index.json` and its entries, signed by an online key the key list names, and each bundle at `blobs/<sha256>.calcite`. The directory service run under those keys serves the same paths. `keys.calx sign-index` (CAL-2152) writes them from a folder of bundles, which it inspects, publishes and signs through the same store as the directory service. The host is `https://`, or `http://` on the server's own machine for plugin development. Calcite checks it as it checks the official directory: the signatures name the directory's ID, and what it has seen of that directory, kept by ID, stops it going back to an older index, such as one that still lists a withdrawn release. Direct GitHub Release URLs aren't accepted (D2359): a release carries no signature and no publication order, gives no withdrawal or rollback protection, and a SHA-256 published beside the bundle can be changed with it.

### Mod Ports

The **Mod Ports** tab lists community-submitted server-side Calcite plugins maintained outside Calcite core. Each release lists the combinations of versions it supports (one `compatibility` row each in [`entry-v1.schema.json`](../../plugins/directory/entry-v1.schema.json)), not separate lists that imply every combination works:

| Who installs it | What each row specifies |
| --- | --- |
| Server owner | Minecraft version and protocol, Calcite version, and required server plugins and their versions. |
| Player | The original client mod and its version, the loader and its version (Fabric, Forge, NeoForge, etc.), and required client dependencies and their versions, or `no_client_install`. |

Link to the original project's Modrinth, CurseForge or official page, never to a client download. Do not rehost client JARs or assets. Credit the original authors and port maintainers separately. Show the license or permission basis, with supporting evidence for admin review kept out of the public entry. Label ports **unofficial** unless the original project confirms official status. Store approval and build provenance do not imply upstream endorsement.

### Creator publishing

`GET /api/v1/creator-keys` returns `{"keys":[{"id","created"}]}` for the signed-in account. `POST /api/v1/creator-keys` takes no body and returns 201 with `{"key":{"id","created"},"token"}`. Only this response contains the bearer token. An account can hold at most ten keys. `DELETE /api/v1/creator-keys/<id>` returns 204 for a key the account owns, otherwise 404. Both writes require the existing browser session, same-site checks and form token. Revocation denies subsequent MCP requests. Ending all sessions for an account also revokes all its creator keys; ordinary sign-out leaves keys active.

An admin key (`D2515`) starts `admin_` and is issued from an admin's browser session the same way, at `/api/v1/admin/mcp-keys`: at most three per admin, each expiring after 30 days, stored only as its SHA-256. `POST /mcp` with one lists only the admin tools, which call the admin API's review, publish, revoke, takedown, media and verification routes and nothing else. Every call checks again that the key's account is in `STORE_ADMINS` and logs the account, key and tool. Ending all sessions for an account revokes its admin keys too.

`POST /mcp` takes an authenticated JSON-RPC request and returns JSON, or 202 with no body for a notification. It accepts only creator and admin bearer keys, not browser or CI credentials. A creator key exposes no admin action. Tools list and edit private drafts, submit archives, and read the caller's review feedback and activity. The projects and releases resources expose the same caller-scoped lists. The list of drafts leaves out their `description` and `translations`, which `get_project` gives, and the list of releases leaves them out of each submission, which `get_release` gives. Studio's `GET /api/v1/projects` leaves them out too, and `GET /api/v1/projects/<id>` gives a draft whole. `list_events` returns up to 100 retained events after the exclusive numeric `cursor` of the last event read. Webhook event bodies and signing are unchanged.

A draft starts at revision 1. Editing or submitting requires the current revision. A draft with a field a listing can't have is refused with `invalid_listing`, the field and why. `PUT /api/v1/projects/<id>` and `PUT /api/v1/profile` answer 400 with the `field` at fault and the `reason`, or only the `reason` when the body as a whole is. Drafts are private to the account and do not reserve an ID. The catalog checks the revision again after inspecting the archive, and the archive must name the requested plugin ID. The draft snapshot and creator notes do not affect the signed entry. First approval still establishes ownership, and the existing upload, review, publication and handover rules apply. MCP accepts archives up to 50 MiB or the operator's lower upload limit ([D2643](../decisions/D2643.md)), and refuses a larger one with `bundle_too_large` and the limit. Beside the archive or the media it carries, a request can have 1 MiB and 1,000 lists, objects and commas. One with more gets the JSON-RPC error `Request too large`. The directory's archive expansion limit and upload quotas still apply.

Set the reverse proxy's `POST /mcp` body limit to `4 * ceil(50 MiB / 3) + 16 KiB`, 69,921,452 bytes, to allow for base64 and JSON framing. A lower `upload_bytes` doesn't lower it, since trailers up to 50 MiB come the same way. Keep the existing limits for the other routes.

### Admin review and release checks (G7.8)

One admin panel covers **all plugins**, including Mod Ports. Admins inspect the submitted version, artifact hash, compatibility, capabilities, provenance and rights information, then **approve** or **reject** that submission. Every new digest, whether an initial release, an update or replacement bytes, starts **pending**. Restaging bytes already on file keeps their decision. Approval applies only to the reviewed plugin ID, release version and SHA-256, and each digest gets one decision. Changing the version or the bytes needs a new decision, even for a previously approved author. The one exception is a verified creator (`D2515`): an admin verifies a GitHub account from its creator page or the admin MCP, and that account's own uploads, of an ID it owns or a first release, are approved as they're staged, recorded as decided by the uploader, and published. Its media is approved the same way. Ending the verification sends its next uploads back to review. An admin's approval publishes the release at once. At most one digest of an ID and release version is ever approved, revoked later or not, so a replacement build takes a higher version.

A plugin ID belongs to the GitHub account whose upload of it is approved first, by numeric account ID, never by login. Only that account's uploads of the ID are staged or approved. The owner changes only by a hand-over record the online key signs (the `handover` document type), from the current owner at the ID's next sequence, or by an admin for a lost or taken-over account or an ID taken in bad faith, with the reason in the record. The store keeps the records in order from the first owner (its own unsigned record of it), refuses one dated after the moment it records it, and the old owner's pending reviews can't be approved after one. The owner can take over a pending upload of the same bytes by another account by uploading them again (`D2313`). A release approved for an owner the ID moved from isn't published until the new owner takes it over the same way, and the online key signs no hand-over unless it was loaded with its key list (`D2338`). A CI upload is taken only from a tag push or a release, by the account that owns the repository, with a token ID not used before, and for an ID that already has an owner: the first release of an ID is uploaded by hand. The owner's own account uploads from any repository it owns. The owner also lists other accounts' repositories, by GitHub's numeric repository ID, whose CI uploads of the ID are staged for it, and a hand-over clears the list. Each hand-over record is kept with the key list that named the key that signed it, so the chain still verifies after that key leaves the list (`D2314`).

Inspection results quote text from the upload: entry names, capability and import names, std.toml's message for a `plugin.toml` that doesn't parse, and other `plugin.toml` values, the last cut to 128 bytes. The rest is bounded only by the upload's limits. `src/plugin/escape.calx` makes that text safe for a terminal or a log only, writing control, bidirectional and invisible characters as `\u{...}`. It leaves Markdown and HTML as they are, so a capability named `<b>x</b>` or one holding a Markdown link passes through unchanged. The admin panel and every other page that shows inspection results must encode that text for its own output, such as HTML-escaping it, and never render it as Markdown.

The admin panel shows each review's inspection notes, kept with the staged upload, and keeps the feedback an admin gives with a decision, which the publisher reads too. Admins also set the featured shelves the store pages show, each on one store tab with a title in every language the site has, and only with IDs listed on that tab. Webhooks tell outside services of project, release and review events. They post over HTTPS only, sign each attempt with the webhook's own secret over the event ID, the attempt's time and the body, retry on a fixed schedule and on an admin's Retry, and never reach a loopback, private or link-local address: the destination is checked when it's saved and the address again when the sender connects. A webhook's answer is never an approval (`D2340`).

Publication is a step of its own, which the service runs right after an approval. It checks that the staged bytes still match the approved key, and a release it refuses stays approved but not public. Installs and auto-updates pick only published, approved releases. A pending or rejected update leaves the last approved release in place for new installs and update checks, and an auto-update only moves forward from a known publication, never back.

G7.8 exercises these cases for a regular plugin and a port, from both manual and CI submissions:

1. Leave a first release pending, then reject it. Neither state exposes it in public listings, the signed index, direct store downloads, installs (including pinned versions or dependencies) or auto-update.
2. Approve a release and submit an update. While the update is pending and after rejection, it stays private and the last approved release remains available to new installs and update checks.
3. Resubmit changed bytes under the same version. The old decision cannot authorize the new digest, and once a digest of that version is approved, other bytes under it are refused at upload and at approval. A trust badge, CI attestation or `--force` cannot bypass review.

`src/test/directory_acceptance.calx` runs these cases end to end through the directory service, with a fake sign-in and CI provider and a throwaway root. It also checks that a takedown takes a release out of listings, storage, installs and update checks, a server that has it installed being told it's withdrawn and the last approved release served again, that a revoke does the same but keeps the bytes, and that a port's listing and signed entry give each combination's server and player requirements, the original project's page, the authors and port maintainers apart, the license or permission, and the status the review set. Its server side is the install and update check the directory client makes on main (`install` and `update` in the test). The install half of `/update --plugins` (`CAL-1917`) goes there, under the same cases, and brings the dependency and `--force` parts of cases 1 and 3 with it.

### On main today

The local building blocks and catalog calls are in place. `/update --plugins` installs approved forward updates for installed bundles known to the configured signed directory. `/plugin` lists, browses, searches, installs, updates, removes and rolls back plugins from the official directory, through the same index checks, plan and installer (D2520, [Installing plugins](../guide/installing-plugins.md)). Updates of running plugins go in through the live reload where the loader takes it, and other changes activate at the next restart, which only a new server binary or `/plugin rollback confirm` starts by itself. Scheduled updates do not install plugins. G7.8 remains open.

- `src/plugin/directory_review.calx` derives the review key from an inspected bundle and counts a release as approved only when exactly one trusted manual decision matches its ID, release version and SHA-256.
- `src/plugin/directory_store.calx` is a local store with private `staging/`, public `blobs/` and a SQLite catalog. A new digest stages as pending and restaging it keeps its decision, a digest is decided once from pending, and only an approved digest whose bytes still match is published. Uploads carry their uploader: the catalog records each ID's owner with its first approval, refuses other accounts' uploads and approvals of it, and changes the owner only by recording a signed hand-over record (`src/plugin/directory_handover.calx`). A unique index keeps one approved digest per ID and release version. A catalog from before owners is refused with a message, never converted. Install and update candidates and downloads come only from published approved rows, with the bytes checked again. A takedown (`D2446`) withdraws an approved release as a revoke does and keeps the admin and their reason, which a revoke may keep too, then removes its bytes from `blobs/` and `staging/`, and an upload of the same bytes is refused. The removal from `blobs/` is noted in the takedown's commit and, when it fails, tried again as a listing image's is (`D2534`). A failed check keeps the installed release instead of falling back to older bytes. The service drives it through `stage`, `decide`, `publish`, `revoke`, `take_down`, `resign`, `sign_index`, the hand-over calls and the CI repository list, passing `now` and the identities it verified: the store reads no clock and no network. An entry is made and signed once, at its first publish, from the draft the upload was staged with, after the entry-v1 member rules the index check runs (`src/plugin/directory_members.calx`) find nothing wrong with it. An index is issued at `now`, or at the last one's issue time when that is at most an hour ahead (`D2338`). Each review keeps the inspection's notes and the admin's feedback, and the store gives admins a review's details, the pending queue with them and the decisions made last; it keeps the featured shelves `src/plugin/directory_featured.calx` reads, once each ID is listed on its shelf's tab (`D2340`). Calls that sign take an `OnlineKey` (`src/directory/online_key.calx`), which the service loads from a key file only its owner can read, once the key list it serves names that key, and which signs nothing at or past its `not_after` (`D2314`).
- `src/plugin/directory_sign.calx`, `src/plugin/directory_canonical.calx` and `src/plugin/directory_index.calx` sign and check the key list, the index and each entry with Ed25519 over their RFC 8785 form, which holds integers only, and pick install and update candidates from a trusted index. An installer takes a download's bytes only from `Index.verified_blob`, for a release of the verified index, after their size, SHA-256 and plugin.toml match it. The index check reads every entry member an updater uses by entry-v1's rules. Documents and keys are valid from when they're signed, and only expiry and sequence numbers are checked against time (`D2296`). A key list is good for at most 366 days and an index for at most 7, and each server keeps the latest `issued` time it trusted as a clock floor for expiry (`D2325`). A key list that drops the key that signed the last index a server saw resets that index's sequence to the list's root-signed index floor, so a stolen online key holds servers back only until the root drops it, and no index below the floor is taken at all (`D2321`). A list that drops a key sets its floor above every index signed before it, and a dropped key is never listed again. `src/directory/keys.calx` signs key lists with `src/directory/key_lists.calx`, which the index tests drive: it never lowers the floor, needs a higher one when a list drops a key, and refuses a key that a file of dropped keys names. That file is given for every list and also records each list the root signs, so a stale `--previous` and a floor below the highest recorded one are refused (`D2326`).
- `src/directory/webhooks.calx` keeps the admins' webhooks in a database of their own: each destination and its secret, each event once as the body every destination gets, and each delivery's attempts, status and next try. It checks destinations when they're saved, signs each attempt and schedules the next. The service records each event from the catalog as it was before the change the event reports, before answering that change, and makes due attempts from its loop, at most 8 at a time, with connections to anything but a public address refused (`D2340`).
- Pruning drops deliveries held for paused webhooks once the event is more than 30 days old. An old event is dropped once it has no deliveries left; a delivery still due to an active webhook can keep it (`D2473`).
- `src/plugin/directory_entry.calx` checks a public entry against its bundle and the manual decision. [`plugins/directory/entry-v1.schema.json`](../../plugins/directory/entry-v1.schema.json) fixes the entry shape, including `approval.decision = "manually_approved"`, the Mod Ports fields and the signature format. Its examples carry placeholder hashes and signatures. An entry has the capabilities the first build to read the store knows in `capabilities`, and every other one its plugin asks for in `owner_granted_capabilities`, so older builds still read the index ([D2602](../decisions/D2602.md)). A server leaves out an entry it can't use and says that release needs a newer version of Calcite, and the rest of the index counts ([D2603](../decisions/D2603.md)).
- `src/plugin/directory_listing.calx` reads the `[directory]` table of a release's `plugin.toml`: its summary, category, tags, links, compatibility rows and a port's credits. `src/plugin/directory_inspect.calx` checks it with the rest of the upload and keeps a draft entry from the bundle alone, which changing the inspection's fields doesn't touch; `finish_entry` adds the approval, creator, route and port status to it. The creator, the submission route, the `Verified CI Build` badge and a port's status come from the directory, never from the upload. The creator is the GitHub account that owns the plugin's ID: its account ID, which says who it is, and for people to read the login it last signed in with and the name on its store profile, if it has them. An entry keeps them as they were when it was first signed, so a rename or a new owner shows from the next release on, while the store's own page always has the current name (`D2549`). `keys.calx sign-index` has no accounts, so its entries have no creator. A name or listing text with a control, invisible or direction-changing character is refused. Index and entry consumers pass over members they don't read, so a later v1 can add optional ones. keys.json stays strict.
- A listing has an icon and up to 8 gallery images, which its ID's owner uploads through the API and an admin approves or rejects one by one, apart from releases (`D2346`). `src/directory/media.calx` reads a PNG's or JPEG's size from its headers and refuses one over the limits, or a JPEG with the bytes that start a scan more than 100 times, before any pixel is decoded, then decodes it and encodes it again: an icon square, 16 to 2048 pixels a side, as a PNG of at most 512; a gallery image 16 to 3840 pixels a side and at most 8.3 million pixels, from half as wide as it is tall to two and a half times as wide, in its own type and fit to 1920 by 1080. Each image is decoded in a process of its own, which has 30 seconds, and which Linux from 6.7 on keeps from opening the directory's files and from ordinary TCP connections (`src/directory/media_process.calx`, `D2608`, `D2618`). A PNG that's pixel art, made of square blocks of one color, of blocks scaled up unevenly, at least twice and with nothing smoothed, or at most 256 pixels a side with at most 256 colors, is brought to one pixel a block and scaled up by the largest whole number that fits those sizes, nearest neighbour. The catalog keeps how many pixels of its own a pixel art image is wide, or its width as it is for pixel art mixed with smooth text, and the API sends that as `pixels`. The store sends such an image as it's stored, not through its image optimizer, and draws it with hard edges wherever it's larger than its own pixels (`D2524`). A gallery image needs alt text, at most 200 characters on one line with nothing hidden. Images are stored by the SHA-256 of the bytes made, in the same storage as blobs, and checked against it when stored and when the cache fills. `src/directory/media_host.calx` serves them on a second listener at an origin apart from the directory's: an approved image once its ID has a published release, cached a year, and a pending one only at its unguessable preview address, never cached. A takedown removes the image and blocks the bytes made and the bytes uploaded. The commit that leaves no listing showing an image also notes that its public file is to go. A removal that fails is tried again when the directory starts and after 1, 5 and 20 minutes and then every hour, until the file is confirmed gone or the image is approved again (`D2532`). The index and entries don't carry images.

## 8. Integration with all existing Calcite features (`CAL-1570`)

| Server Feature | Plugin Host Integration |
| --- | --- |
| **Pre-warmed hot restarts** (`restart.calx`, `handoff.calx`) | The child prepares native artifacts, compiles WASM modules and warms the pack cache before the freeze. It maps native libraries, instantiates WASM and runs `on_load` only after taking the world lock and restoring plugin state. Only successful loads contribute packs. The handoff carries session data, tasks, messages, random streams and I/O handle counters. Contract checks determine whether players stay in play, reconfigure or transfer. |
| **Live hot reload** (`/plugin reload`, [reloading](reloading.md)) | Native and WASM plugins, by ID or `all`. The new version is made ready off the tick (found by ID, checked, capabilities decided, native library extracted, built or copied), then swapped at the tick barrier: the old `on_unload`, the new `on_load` stages its registrations, then `@on_reload` runs once the replacement is accepted. Host-owned records, sessions, mail and random streams stay, and saved records migrate through `@migrate` as they are read. The old version's async I/O is cancelled. A failed swap puts the old version's registrations back, and a new version's config defaults are saved only once it takes over. Services keep their handles across a reload where the new version exports them again at a version every caller looked them up with; a version that breaks a caller is refused unless the caller is reloaded after it, which `--cascade` does for the plugins that depend on it or call its services. Refused with a translated reason while inputs are recorded or replayed, past 32 native reloads in a run, for changed capabilities or packs, and with a pointer to `/restart` for plugins that generate terrain or change network hooks. The new version may redeclare the same content and hooks in `on_load`, keeping the installed registrations and their IDs and handles. The default registry policy requires `/restart` for synced registry changes. With `reconfigure`, append-only changes install after a worker fence, and online players pass from Play to Configuration and back on the same socket without a second server-side join. |
| **`/update` & `/upgrade`** (`updater.calx`) | Wires up `--plugins` (on `update`) and `--no-plugins` (on `upgrade`). Publishes `plugin_api` and `protocol` in `releases.json`; checks semver `api_version` and `mc_version`/`protocol` across installed plugins; verifies SHA-256 + Ed25519 signatures; **refuses `/upgrade` by default** with an incompatible plugin list and `--force` / `--no-plugins` guidance; backs up `plugins/` + `plugins-data/` during `/upgrade`; rolls back updated plugins on `/update rollback`. |
| **Built-in profiler & viewer** (`profiler.calx`, `calcitemc.com/profile`) | Always-on zero-alloc per-plugin and per-handler timings, call counts, budget hits, and heap usage integrated into `profiler.calx`, `/tps`, `/mspt`, `/health`, `/profile`, lag spike autopsies (`profile-spike-ms`), and a Plugins tab in `calcitemc.com/profile`. |
| **Crash guard, containment, quarantine** (`supervisor.calx`, `contain.calx`, `quarantine.calx`) | Plugin panics/timeouts stay contained, write `crash-reports/plugin-<time>-<id>.txt`, free the plugin heap, and auto-disable with loud OP/log alerts without tripping the supervisor. `push_context("plugin:<id>:<handler>")` attributes hard crashes in trusted native plugins so `/quarantine` can add `kind: "plugin"` and stop crash loops. |
| **Rescue journal** (`storage/rescue.calx`) | Plugin `@save` deltas flush into the rescue journal every `rescue-interval-ticks` alongside vanilla chunks and players so hard crashes never desynchronize plugin data from world state. |
| **Boot cache & data packs** (`boot.calx`, `pack/`) | Plugin `data/` packs load via `pack.repository` in deterministic dependency/ID order and enter `boot.calx`'s cache fingerprint so warm boots remain fast. |
| **Input recording & `--replay`** (`link.calx`) | Records plugin manifest digest, tick wall-clock, async I/O responses, and what the clock decided of plugin calls on the tick (over budget, skipped for a spent budget, a provider gated, a WASM call stopped at the fuel it had burned); `--replay` replays recorded I/O deterministically without external calls and forces those verdicts instead of its own clock's (D2311). Verdicts on loading calls are not recorded yet. |
| **Multi-language i18n** (`i18n.calx`, `check_i18n.calx`) | All plugin commands, notices, conflict/fault alerts, logs, and new `calcite.properties` keys localized across all 7 languages (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`) plus `site/src/lib/i18n/settings-docs.ts` and `docs/i18n/`. Exposes `player.locale()` to plugins. |
| **Management RPC, RCON, Query, Dashboard, Pregen, Velocity** | Plugin list/status/reload endpoints in `management.calx`/`rpc.calx`; plugins granted `management_rpc` add their own `plugin:<id>/<name>` methods with `@rpc_method`, listed in `calcite:plugins` and removed when the plugin is disabled or unloaded ([services](services.md#management-rpc-methods)); console/RCON `Sender` commands; configurable GS4 `query.calx` plugin list; plugin count and MSPT in `dashboard.calx`; custom worldgen works with `/pregen`; Auth provider integrates with Velocity forwarding. |

ABI function 13, `server_broadcast`, queues a checked system message from a region or global callback. Successful callbacks commit their messages for delivery at the tick barrier. The console sees every message; online players receive it in join order, filtered by the requested permission if set.

Event 11, `command_preprocess`, runs before a player, console, or RCON command executes, in the player's region or the global console phase. Event handlers can cancel the command. Replacing console or RCON text also requires the `console` capability; without it the host returns `missing_capability` and leaves the text unchanged. Blank replacements, a leading slash that isn't part of a registered command's name, illegal chat characters, and text over 32,767 UTF-16 code units prevent the command from running. The source's authority does not change. The server verifies any signed arguments on the original command; only unchanged text keeps those arguments. For rewritten player input, the server refreshes the command projection and applies the same secure-chat restrictions as unsigned client input. This is a raw command event, not a resolved whisper-recipient event.

Event 7, `player_teleport`, runs before command, plugin, Nether or End portal, ender pearl, and chorus fruit teleports. It can cancel the move or replace its destination and adds the read-only `cause` field. An invalid final destination or a player who is no longer live after the callback prevents the move. Respawn remains on `player_respawn`. A handler cannot recursively request a player teleport with `player_teleport`. Client-driven dispatches use the client budget. Replay dispatches from the original inputs without logging rewritten commands or destinations separately.

Global plugins granted `console` can queue commands with ABI function 82, `command_run_console`. Only a successful callback commits its queue. At the console phase of the tick barrier, the server takes the queued commands in order and runs them with the same authority as its console. Commands queued while that phase runs wait for the next barrier. Replay regenerates plugin commands from the recorded callbacks instead of recording them again as operator input.

### Hot restart boundary

No guest code runs during prewarm. The child can reuse a compiled WASM module by artifact hash and cached pack data by boot fingerprint, after checking the current artifacts and loading the plugins. The parent finishes the current input cut, runs `on_unload` and settles staged writes and tasks. Format 8 still carries sessions and queued, routed and retained mail. Its plugin payload reads version 1 and writes it when no version 2 fields are needed.

- The parent owns every submitted operation until it gives up the world. Freeze does not collect another batch. If the child fails, the parent resumes normal recorded cuts, including results that arrived while frozen. On success the parent cancels outstanding work and drops unread results. Only handle counters cross the boundary. Canceling cannot undo an external effect that already happened, and the host never retries it.
- The child can reserve handles during probation, but starts no external work and fires no tasks until the first input cut after the parent releases it. That cut is scheduler tick one. Each plugin can defer up to 256 socket writes totaling at most 16 MiB across calls and regions. Further writes return `denied`. Canceling a socket frees its held writes. A failed child discards its requests. A plugin that submits a new request on every load is asking for a new operation.
- Firings already taken from the scheduler but still awaiting the world phase travel in dispatch order, separately from future repeats. They run once for surviving owners. Tasks still in the scheduler keep their remaining delay, at least one tick.
- While an adopted connection is configuring, extracted firings wait and one-shots stay scheduled. Repeats skip each missed period without accumulating callbacks. When that connection returns to play, extracted firings run first, overdue one-shots run once, and repeats fire on their next scheduled tick. Disconnecting discards the player's work, even if the same player reconnects.
- Each loaded plugin's gameplay streams resume at the next draw from their four saved generator words, by plugin and place. Load-time draws are separate, as on cold start. New streams use the world seed. The input log records the starting plugin state, player staging and adoption outcomes, and the release cut. Adopted connections replay from decrypted frame bytes, without inherited sockets or cipher keys.

## 9. Parallel execution waves and task map

- **Wave 1 (3 parallel tracks):**
  - `calcite`: CAL-101 + CAL-898 (parallel lockstep regions + sim-distance merge)
  - `calcite`: CAL-1556 + off-thread entity NBT decode + incremental chunk sets
  - `calcite`: CAL-1562 (lock `calcite_v1` ABI schema)
- **Wave 2 (4 parallel tracks):**
  - `calcite`: CAL-1561 (intra-region parallelism: Level 1 read-only pre-passes + Level 2 checkerboard/islands)
  - `calx`: CLX-390 + CLX-620 (`--cdylib` / `--plugin` + `--safe-only` + `trusted_required`)
  - `calx`: CLX-74 (isolated plugin heap + zero-leak panic) + CLX-6 (loop/recursion fuel checks)
  - `calx`: CLX-7 (`wasm32` target)
- **Wave 3 (4 parallel tracks once Wave 1 + Calx `--plugin`/`CLX-74`/`CLX-6` land):**
  - `calcite`: CAL-1562 (binding/doc codegen)
  - `calcite`: CAL-1563 (native loader, `.calcite` bundles, isolation, budgets, dev source compiler)
  - `calcite`: CAL-1564 (SDK, NBT persistence + rescue journal, configs, permissions, commands, datapacks, async I/O)
  - `calcite`: CAL-1565 (extensible custom registries + modloader handshake/config tasks)
- **Wave 4 (7 parallel tracks):**
  - `calcite`: CAL-1566 (Tier 1 events)
  - `calcite`: CAL-1567 (Worldgen + Dynamic Worlds providers)
  - `calcite`: CAL-1568 (Mob AI, Pathfinding, Combat, Physics, Mechanics providers)
  - `calcite`: CAL-1569 (Network/Virtual/Auth providers, custom archetypes/GUIs/dialogs, inter-plugin services/events)
  - `calcite`: CAL-1570 (Hot reload, hot restarts, `/update` & `/upgrade`, profiler/viewer, RPC/Query/dashboard/i18n)
  - `calcite`: CAL-1571 (Wasmtime sidecar runtime + worker `Store` pools + Native-WASM interop)
  - `infra`: CAL-1574 (Free official Calcite plugin directory, content-addressed blob storage/CDN, admin review of exact releases before signing, Mod Ports, and BYO-CI OIDC submission)
- **World storage track (`P7.13f`, design in CAL-1715, split from CAL-1567):**
  - `calcite`: CAL-1716 (P0 pinned providers and crash recovery), then CAL-1717 (P1 lossless section deltas and bounded I/O); both feed G7.9
  - `calcite`: CAL-1718 (P2 conversion, maintenance and profiling, before a production recommendation) and CAL-1719 (P3 optional snapshots and clones); not gates
- **Wave 5 (Acceptance & Gate CAL-30):**
  - `calcite`: CAL-1572 (5 sample plugins + Worldgen [native + WASM], Mob AI/Combat, and Modded-client showcase plugins + acceptance tests)
  - `calcite`: CAL-1573 (Plugin developer guide, generated API docs, `HOST_API.md` + 5-language updates)
