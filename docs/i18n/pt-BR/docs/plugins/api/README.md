---
title: calcite_v1 reference
description: The calcite_v1 plugin ABI, generated from its one definition, plugins/api/v1/calcite_v1.toml.
---

# calcite_v1 reference

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Version 1.0, from [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml). The design is in [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md) (D2274).

The stable, flat ABI between Calcite and its plugins. Native plugins reach it through the host table handed to `calcite_v1_bind`; WASM plugins import the same functions from the module `calcite_v1`. Arguments are plain C and WASM values only: integers, floats, 64-bit handles, a context token, and pointer and length pairs into the plugin's own memory.

## Calling convention {#calling-convention}

- Every function takes the context token first and returns an `i32`. A negative value is a [status](#statuses). Zero or more is success: 0, a count, a bool, or the length of a result in bytes, as the function says.
- A `bool` is a `u32` 0 or 1, an enum is a `u32`, and handles and context tokens are `u64`.
- A `str`, `bytes` or layout argument is a pointer and a length into the plugin's own memory. A `str` is UTF-8. A layout is its record's little-endian bytes, and `layouts:` is several records one after another.
- A scalar result is written to an out pointer passed last. A `str`, `bytes` or layout result is written to a buffer passed last as a pointer and a capacity: the function returns the result's whole length, and if that's more than the capacity it writes nothing and the host keeps the bytes for this invocation (dropping them when it ends), so the caller grows the buffer and reads them with `take_result` without running the call again. The SDK does this itself.
- Native plugins call through the `CalciteHostV1` table handed to `calcite_v1_bind`, whose slots are in function ID order and take the table's `host` pointer first. WASM plugins import each function from the module `calcite_v1` under its name. The SDK's `calcite.abi` module calls `calcite_v1_<name>` either way: its native shim defines them over the table, and on `wasm32` they're the imports.
- The host calls a plugin only through its [exports](#exports), and the plugin pulls each call's input with `invocation_input`, so the host never writes into plugin memory uninvited.
- Every call is checked the same way for native and WASM plugins: the token matches the exact token the host minted for a live invocation, its scope is one the function accepts, the load phase if the function needs it, the function's feature, and the capability it needs.

## Versioning {#versioning}

- A plugin built against major version N loads on any host of major version N (D35). The host reads `calcite_v1_plugin_abi` first and refuses another major version with a clear message.
- A minor version only appends: functions, events, providers, enum values, statuses, features and capabilities, each marked with the version that added it. Function IDs are dense and never reused.
- A plugin checks `has_feature` before relying on any feature but `core`. A function from a newer minor version returns `unsupported` on an older host: the native shim checks the table's `fn_count`, `struct_size` and non-NULL slot pointers, and the host links an unknown WASM import to a stub that returns it.
- Functions marked protocol-pinned read or write raw packets. A plugin using them declares its `protocol` range in `plugin.toml`, and when the server's protocol is outside it the host refuses to load it and `/upgrade` refuses to go on by default. Everything else is version-resilient: IDs are resolved by name at load, never baked into the plugin.

## Pages {#pages}

| Page | Covers |
| --- | --- |
| [Core](core.md) | The ABI version, features, capabilities, errors, logging, and the input and output of the current invocation. |
| [Server, time and randomness](server.md) | Game time, the tick's wall clock, the player directory, broadcasts and the plugin's own deterministic random streams (D44). |
| [IDs com namespace](id.md) | Os IDs com namespace são resolvidos para identificadores de execução durante o carregamento. Assim, os plugins compilados não embutem os IDs numéricos do jogo vanilla e continuam funcionando quando o Minecraft é atualizado, sem recompilação. |
| [Texto](text.md) | Os componentes de texto atravessam a ABI em NBT, o mesmo formato que o protocolo usa. |
| [Players](player.md) | Players by handle: names, locations, messages, teleports, game modes and connections. |
| [Entities](entity.md) | Entities by handle, and entity snapshots in bulk. |
| [Worlds](world.md) | Worlds, heightmaps, sounds and particles, and worlds made at run time. |
| [Blocks and chunks](block.md) | Block states one at a time and in bulk boxes and chunk sections, and block entity NBT. |
| [Inventories and items](inventory.md) | Inventories by handle, virtual containers, and item stacks as NBT. |
| [Events](event.md) | Subscribing to events, changing and cancelling the current one, and plugin-defined events. |
| [Commands](command.md) | Brigadier command trees registered at load, replies to senders, and console commands. |
| [Permissions](permission.md) | Permission nodes with defaults by op level, and checking them. |
| [Persistent and session data](data.md) | Host-owned NBT records per player, entity, chunk, world or the global instance, saved beside the world and in the rescue journal (D36). |
| [Configuração](config.md) | O arquivo `config.toml` do plugin. |
| [Tasks](task.md) | Delayed and repeating tasks that follow their owner across regions. |
| [Messages](message.md) | Messages between a plugin's instances and to other plugins, delivered at the barrier in a fixed order (D16, D50). |
| [Services](service.md) | Typed services one plugin exports and others call, native or WASM alike. |
| [Custom registries](registry.md) | Append-only custom registry entries registered at load, before the world loads. |
| [Providers](provider.md) | Claiming game systems to wrap or replace, and calling the next provider or vanilla's. |
| [Worldgen](worldgen.md) | A chunk stage's sections, heightmaps, entities and block entities, in a worldgen context. |
| [Virtual objects](virtual.md) | Packet-only objects shown to chosen players. |
| [Async I/O](async.md) | Off-tick I/O whose completions enter the tick as recorded inputs, so `--replay` reproduces them without the outside world (D21). |
| [Protocol and connections](net.md) | Raw packets, the handshake, custom payload channels, configuration tasks, registry remapping and login decisions. Raw packet functions are protocol-pinned. |
| [Management RPC](rpc.md) | Methods a plugin adds to the management server's JSON-RPC API, which its clients call. |
| [Events](events.md) | Every event, its scopes and its fields. |
| [Providers](providers.md) | Every replaceable game system and its ops. |
| [Types](types.md) | Enums and the layouts of bulk records. |

## Statuses {#statuses}

| Status | Code | Means |
| --- | --- | --- |
| `ok` | 0 | The call succeeded. |
| `bad_argument` | -1 | An argument is out of range, an enum value isn't defined, or a pointer and length don't fit in the plugin's memory. |
| `bad_handle` | -2 | A handle is null where one is required, or of the wrong kind. |
| `stale_handle` | -3 | A handle's generation no longer matches its slot: the player left, the entity was removed, or the task ended. |
| `unsupported` | -4 | This host doesn't provide the function or its feature, or a newer minor version added it. Check `has_feature` first. |
| `wrong_scope` | -5 | The function can't be called from the scope of this context token, such as a region function from a worldgen worker. |
| `wrong_phase` | -6 | The function isn't valid at this point: it's only valid while the plugin loads, before the world does, and the load has finished; or it changes something and the call only reads, as `mob_ai`'s `sense` does; or it hands a provider's call on outside that call, or a second time in one. |
| `missing_capability` | -7 | The plugin wasn't granted the capability the function needs. |
| `stale_context` | -8 | The context token doesn't match a live invocation, or belongs to one that has ended, so its views are gone. |
| `not_found` | -9 | The named thing doesn't exist: an ID, a world, a player, a service or a stored record. |
| `denied` | -10 | The host refused the request, such as a teleport another plugin cancelled or a permission the player lacks. |
| `out_of_region` | -11 | A position or entity is outside the chunks the calling region owns. Send a message to reach it instead. |
| `conflict` | -12 | The name, ID or exclusive provider target is already taken by another plugin. |
| `bad_utf8` | -13 | A string argument isn't valid UTF-8. |
| `bad_layout` | -14 | A bulk buffer's length doesn't match its layout, or NBT bytes don't decode. |
| `budget_exceeded` | -15 | The plugin ran past its tick or worldgen budget, and the host stopped the invocation. |
| `protocol_mismatch` | -16 | A protocol-pinned call doesn't match the protocol version this server speaks, or the plugin's declared `protocol` range. |
| `io_error` | -17 | An async operation failed outside the plugin: the network, the disk or the database. |
| `pending` | -18 | An async operation hasn't completed yet. |
| `internal` | -19 | The host failed in a way the plugin can't fix. The host logs the details. |
| `service_failed` | -20 | The service a `service_call` reached, or the provider `provider_call_next` reached, panicked, trapped, ran past its own budget or answered over 1 MiB. Nothing it did stands. |

## Scopes {#scopes}

| Scope | Token value | SDK type | Covers |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | A region's tick: events, player commands, tasks on players, entities and chunks, and messages to a position. Views of anything in the region are valid until the handler returns (D16, D50). |
| `global` | 2 | `GlobalCtx` | The global phase on one thread: loading and unloading, `@every` timers, messages to the global instance, and console commands. It reaches regions only through messages. |
| `worldgen` | 3 | `WorldgenCtx` | A chunk worker thread: a generation stage or a chunk storage call. Stateless, and seeded per world seed, plugin, chunk and stage, so calls may run in any order and in parallel. |
| `net` | 4 | `NetCtx` | A connection's network handling: status pings, login, configuration, raw packets and custom payloads, before or outside the region tick. |

## Context tokens {#context-tokens}

The context token is a `u64` minted by the host for each invocation: the invocation slot in bits 0 to 31, its serial in bits 32 to 55, the scope (1 region, 2 global, 3 worldgen, 4 net) in bits 56 to 59, and flags in bits 60 to 63, where bit 60 marks the load phase. Every function takes it first. A token that doesn't match the exact token the host minted for a live invocation gives `stale_context`.

## Handles {#handles}

A handle is a `u64`: the slot index in bits 0 to 31, the slot's generation in bits 32 to 55 and the handle kind in bits 56 to 63. Zero is the null handle. A handle whose generation no longer matches its slot gives `stale_handle`. For a `registry_entry` handle the index is the entry's runtime numeric ID in its registry, which bulk buffers carry as a `u32`, except during pack discovery. A custom entry in a pack-backed registry then has bit 31 set in its index. Its handle remains valid for `id_name`; resolve the name again after load for the numeric ID.

| Kind | Code | Storable | Is |
| --- | --- | --- | --- |
| `player` | 1 | sim | An online or known player. |
| `entity` | 2 | sim | An entity in a loaded chunk. |
| `world` | 3 | sim | A loaded world (a dimension). |
| `chunk` | 4 | sim | A chunk column, for chunk data and chunk tasks. |
| `inventory` | 5 | não | A container's or player's inventory, or a virtual container. |
| `registry_entry` | 6 | sim | An entry valid for this server run. Its index is the runtime ID unless bit 31 is set during pack discovery. Resolve the name after load for the final ID. |
| `task` | 7 | sim | A scheduled task. |
| `scratch` | 8 | não | A host-owned scratch buffer holding a large result, read in slices from an offset with `scratch_read` and released with `scratch_free` (or when the invocation ends). |
| `connection` | 9 | não | A client connection, from the handshake on. In a net call, `0x0900000000000000` (kind 9, generation and slot zero) names the current connection. Region and global calls require a live handle. |
| `config_task` | 10 | sim | A configuration task the plugin registered. |
| `virtual_object` | 11 | sim | A packet-only object shown to chosen players. |
| `async_op` | 12 | sim | An async I/O operation in flight or completed. |
| `service` | 13 | sim | A service one plugin exports for others. |
| `subscription` | 14 | sim | An event or packet subscription. |
| `provider` | 15 | sim | A claim on a game system. |
| `command` | 16 | sim | A registered command. |
| `rpc_method` | 17 | sim | A method registered on the management server's JSON-RPC API. |

## Features {#features}

| Feature | Bit | Since | Covers |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | Logging, time, IDs, text, players, entities, worlds, blocks, inventories, events, commands, permissions, data, config, tasks and messages. Every host has it. |
| `worldgen` | 1 | 1.0 | Worldgen providers and the worldgen functions that read and write a chunk stage's sections. |
| `dynamic_worlds` | 2 | 1.0 | Creating and unloading worlds at run time, with custom generators and chunk storage. |
| `custom_registries` | 3 | 1.0 | Registering custom blocks, block states, items, data components, entities, block entities, fluids, menus, recipes, particles and sounds before the world loads. |
| `providers` | 4 | 1.0 | Claiming replaceable game systems: mob AI, pathfinding, spawning, combat, physics, block rules, loot, recipes, trades, chunk storage, authentication, permissions and per-player views. |
| `virtual` | 5 | 1.0 | Objetos exibidos apenas por pacotes aos jogadores escolhidos: blocos e entidades virtuais, hologramas, barras de chefe, placares laterais, equipes, entradas da lista da tecla Tab, câmeras e bordas do mundo individuais. Os demais tipos e `inventory_open_virtual` retornam `unsupported`. |
| `async_io` | 6 | 1.0 | Off-tick HTTP, files in the plugin's folder, a per-plugin SQLite database and sockets, whose results enter the tick as recorded inputs (D21). |
| `raw_packets` | 7 | 1.0 | Protocol-pinned access to raw packets and the handshake. A plugin using it declares its `protocol` range in `plugin.toml`. |
| `modded_clients` | 8 | 1.0 | Configuration tasks, custom payload channels and per-connection registry remapping, for server-side ports of client mods. |
| `services` | 9 | 1.0 | Services one plugin exports and others call, across native and WASM plugins. |
| `plugin_events` | 10 | 1.0 | Events one plugin defines and fires, which other plugins subscribe to. Native and WebAssembly plugins have it; a plugin on another runtime doesn't. |
| `management_rpc` | 11 | 1.0 | Methods a plugin adds to the management server's JSON-RPC API. |

## Capabilities {#capabilities}

A plugin requests capabilities in `plugin.toml`. Those granted on request need nothing more; the rest need the operator to grant them in `plugins/capabilities.toml` (D15).

| Capability | Bit | Granted on request | Allows |
| --- | --- | --- | --- |
| `events` | 0 | sim | Subscribe to events and change their outcome. |
| `commands` | 1 | sim | Register commands and reply to their senders. |
| `world_write` | 2 | sim | Change blocks, block entities, entities and inventories. |
| `player_admin` | 3 | sim | Kick and transfer players and change their game mode or abilities. |
| `persistence` | 4 | sim | Store saved and session data beside the world (D36). |
| `messaging` | 5 | sim | Send messages to other plugins, define plugin events, and export and call services. |
| `virtual` | 6 | sim | Show packet-only objects and virtual containers to players. |
| `files` | 7 | sim | Read and write files inside the plugin's own folder. |
| `sqlite` | 8 | sim | Use the plugin's own SQLite database. |
| `registries` | 9 | não | Register custom content, which changes saved worlds and what clients must know. |
| `providers` | 10 | não | Wrap or replace a game system. |
| `dynamic_worlds` | 11 | não | Create and unload worlds. |
| `console` | 12 | não | Run commands as the console. |
| `net_http` | 13 | não | Make HTTP and HTTPS requests to other hosts. |
| `sockets` | 14 | não | Open TCP, UDP and WebSocket connections. |
| `raw_packets` | 15 | não | Read, change and cancel the raw packets clients send and are sent, send raw packets, and change handshakes. |
| `auth` | 16 | não | Decide logins as the authentication provider. |
| `modded_clients` | 17 | não | Register custom payload channels and configuration tasks, send custom payloads, remap registry IDs per connection, register items with no `base`, which only a modded client shows, and register blocks a vanilla client would be shown otherwise than the server has them. |
| `session_op` | 18 | não | Override online players' operator levels until disconnect. Requires an explicit grant, even for trusted plugins. |
| `management_rpc` | 19 | não | Register methods on the management server's JSON-RPC API, which its clients call with the management secret. |

### Imports by capability {#imports-by-capability}

A `plugin.wasm` that imports one of these `calcite_v1` functions must ask for its capability in `plugin.toml`. The plugin directory checks an upload's imports against this table before review. Functions not listed need no capability.

| Capability | Imports |
| --- | --- |
| `events` | `event_subscribe`, `event_lookup` |
| `commands` | `command_register` |
| `world_write` | `player_teleport`, `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect`, `entity_nbt_merge`, `block_set`, `blocks_write`, `block_entity_nbt_merge`, `chunk_section_write`, `inventory_set`, `team_create`, `team_remove`, `team_format`, `player_set_team`, `entity_remove_effect`, `player_heal`, `container_set_loot_table` |
| `player_admin` | `player_set_game_mode`, `player_kick`, `player_transfer`, `player_set_abilities` |
| `persistence` | `data_read`, `data_write`, `data_remove` |
| `messaging` | `event_define`, `event_fire`, `message_send_plugin`, `service_export`, `service_lookup`, `service_call` |
| `virtual` | `inventory_open_virtual`, `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `player_set_prefix` |
| `files` | `async_file` |
| `sqlite` | `async_sql` |
| `registries` | `registry_register`, `block_states_register` |
| `providers` | `provider_claim`, `permission_invalidate`, `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target`, `mob_attack`, `goal_remove`, `goal_move`, `goal_add`, `path_malus_set`, `path_block_type_set`, `provider_claim_ops`, `worldgen_claim` |
| `dynamic_worlds` | `world_create`, `world_unload`, `storage_claim`, `world_open_state` |
| `console` | `command_run_console` |
| `net_http` | `async_http` |
| `sockets` | `async_socket` |
| `raw_packets` | `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace`, `packet_intercept_for` |
| `auth` | `auth_complete` |
| `modded_clients` | `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap` |
| `session_op` | `player_set_op_level`, `player_clear_op_level` |
| `management_rpc` | `rpc_register` |

## Exports {#exports}

| Symbol | C signature | Returns | Does |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | The ABI version the plugin was built against, as `major << 16 \| minor`. | Read before anything else. A plugin whose major version differs from the host's is refused with a clear message (D35). |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | The plugin's ABI version on success, or 0 if the table is invalid or its major version differs. | Native plugins only. Hands the plugin the host table, which the SDK's native shim keeps and calls through. The host calls it once, after `calx_init` and before `on_load`. Native only. |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | Zero or more on success; a negative status fails the load, and the host logs it. | The plugin's load, in a global context in the load phase: register commands, permissions, events, registries, providers and services here. |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | Zero or more on success. | The plugin's unload, in a global context, before a reload, a hot restart's handoff or shutdown. Host-owned data stays with the host. |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | Zero or more on success; a negative status counts as a fault toward auto-disable (D25). | Every other call from the host to the plugin: events, commands, tasks, messages, provider operations, services, async completions, packets and configuration tasks. |
