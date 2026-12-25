# Keeper

Keeper is the working sample for the world protection, change log and area edit calls in
[`plugins/sdk/world_tools.calx`](../../sdk/world_tools.calx) (`world_guards_set`,
`world_changes_watch` and `world_edit`, plugin API 1.11). It guards one box, logs what changes
in that world to the server log, and can queue a one-block edit and undo it. It is a starting
point for a protection or audit plugin, not a finished claim or rollback system: there are no
members, polygons or per-player rules in the sample, only the one box below.

## Build and install

Build from this folder with `calx build --plugin keeper.calx` (native) or
`calx build --target wasm32 keeper.calx` (WebAssembly), install the result beside
[`keeper.toml`](keeper.toml) in the server's `plugins` folder, and put the box in
`plugins/keeper/config.toml`. The manifest asks for `commands`, `events`, `persistence`,
`action_audit` (the change log) and `world_write` (the guards and the edit). With
`require-trusted-plugins=true`, grant those under `[plugins.keeper]` in
`plugins/capabilities.toml`. The commands need `keeper.admin`, which defaults to operators.

## Configuration

`/keeper` applies the box below when the server starts, after a reload, and again on every
20-tick poll, so editing `config.toml` and reloading the plugin takes effect within a tick of
the next poll. Corners may be given either way round; Keeper reads low to high.

| Key | Default | Meaning |
| --- | --- | --- |
| `world` | `"minecraft:overworld"` | Dimension guarded and logged. |
| `min_x`, `min_y`, `min_z` | `-8`, `-64`, `-8` | Low corner of the box, inside it. |
| `max_x`, `max_y`, `max_z` | `8`, `128`, `8` | High corner, inside it. |
| `message` | `"This place is kept. Ask an operator for help."` | Shown above the hotbar to a refused player. |

## Commands

Both spellings below need `keeper.admin`. Commands are shown as the player types them; the
status uses `Label: Value` fields separated by ` | `.

- `/keeper` — status: world, box, where the change log was read to, and the demo edit.
- `/keeper demo` — queue an edit setting a gold block at the box's low corner, expecting
  whatever block is there when queued. The edit runs from the next tick; watch for the
  `keeper edit <n> done: ...` line in the server log.
- `/keeper undo` — queue that edit's undo rows as a new edit, restoring the block it replaced.

Unknown actions answer with the three forms above.

## What the guard refuses

One guard box covers the configured corners. It denies the usual player acts (breaking,
placing, using, opening, using entities, hurting animals and monsters, trampling) to everyone
— the sample names no members, so operators are refused too — plus explosions and fire, and it
denies fluids and pistons only where they come from outside the box. The plugin's own changes
are never refused by its own box, which is what lets `/keeper demo` edit inside it. The server
enforces the box itself, without calling the plugin, and the boxes are saved with the world:
they hold from before the first tick after a restart, and while the plugin is disabled by a
fault, but not while the plugin is absent. See [`world_guards_set`](../../../docs/plugins/api/world.md#world_guards_set)
for the full cause list, priorities, polygons, members and groups a production plugin can use.
Commands and other plugins are not refused unless the box names those causes; entry and exit
are refused only if the box names them. This sample names neither.

## What the log records

Keeper watches its world with block changes and block-entity/container data (dropped-item and
placed-entity changes are off in the sample), then every 20 ticks reads the changes since its
saved cursor and logs one line per change:

```text
keeper change <game time> <x>,<y>,<z> kind <kind> cause <kind> [plugin <id>] [entity <type>] [actor <uuid>]
```

The cursor is saved only after a page is logged. The server keeps at most 262,144 changes or
32 MiB per watched world and drops the oldest past that; a page then reports them as missed.
After a restart a kept cursor always reads as an unknown number missed, with the page starting
at the oldest change kept, so a few changes can be logged twice across a restart. Keeper logs
that count as a warning rather than pretending the log is complete. The log is a written record
for operators; it is not kept as plugin data and cannot by itself roll a block back (the queued
edit's undo rows can, within their limits below).

## The demo edit and its undo

`/keeper demo` queues a `world_edit` of one block at the low corner. Edits replace blocks
without dropping what they held, load the chunks they need as they reach them, and go on if the
plugin unloads; a block that is not the expected one, or that another plugin's guard refuses,
is left alone and counted as a conflict in the `keeper edit ... done` log line. The undo rows
are kept for 12,000 ticks after the edit ends, so `/keeper undo` only works while they remain
(and Keeper forgets them as soon as it queues the undo). One plugin may hold at most 64 MiB of
edits and undo rows in a world. Expected-state checking is what keeps the undo from overwriting
whatever someone else built there in the meantime.

## Tests

`src/test/plugin_keeper.calx` builds this sample as native and WebAssembly plugins, starts each
on a loopback flat world with the box narrowed to `0,-60,-2` to `4,-57,2`, and checks:
a player block break inside the box is refused while one outside succeeds, `/keeper demo`
places the gold block and the change log names Keeper as its cause, and `/keeper undo`
restores the air it replaced. See [Testing a plugin](../../../docs/plugins/testing.md).
