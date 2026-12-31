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

Keeper puts up the box below when the server starts and after `/plugin reload keeper`, so reload
it after a change of `config.toml`. Corners may be given either way round.

When `world` names another world, the box in the old one is taken down. If the old world isn't
loaded then, its box stays, as it is saved with that world.

| Key | Default | Meaning |
| --- | --- | --- |
| `world` | `"minecraft:overworld"` | Dimension guarded and logged. |
| `min_x`, `min_y`, `min_z` | `-8`, `-64`, `-8` | Low corner of the box, inside it. |
| `max_x`, `max_y`, `max_z` | `8`, `128`, `8` | High corner, inside it. |
| `message` | `"This place is kept. Ask an operator for help."` | Shown above the hotbar to a refused player. |

## Commands

All of them need `keeper.admin`. The console can run them too.

- `/keeper` shows the world, the box, where the change log was read to, and the demo edit.
- `/keeper demo` queues an edit that sets a gold block at the box's low corner. The edit runs
  from the next tick, and the server log gets a `keeper edit <n> done: ...` line.
- `/keeper undo` queues that edit's undo rows as a new edit, which puts back the block it
  replaced.

## What the guard refuses

One guard box covers the configured corners. It denies the usual player acts (breaking,
placing, using, opening, using entities, hurting animals, trampling) to everyone. The sample
names no members, so operators are refused too. It also denies explosions and fire, and
fluids and pistons only where they come from outside the box. Visitors can still hurt monsters
and step on pressure plates and tripwires, as those have causes of their own. The plugin's own changes
are never refused by its own box, which is what lets `/keeper demo` edit inside it. The server
enforces the box itself, without calling the plugin, and the boxes are saved with the world:
they hold from before the first tick after a restart, and while the plugin is disabled by a
fault, but not while the plugin is absent. See [`world_guards_set`](../../../docs/plugins/api/world.md#world_guards_set)
for the full cause list, priorities, polygons, members and groups a production plugin can use.
Commands and other plugins are not refused unless the box names those causes; entry and exit
are refused only if the box names them. This sample names neither.

## What the log records

Keeper watches its world's blocks, what containers and other block entities hold, and item
frames, paintings, armor stands, boats, minecarts and end crystals being put up and lost.
Dropped items are off in the sample. Every 20 ticks it reads up to 100 changes since its saved
cursor and logs one line for each:

```text
keeper change <game time> <x>,<y>,<z> kind <kind> cause <kind> [plugin <id>] [entity <type>] [actor <uuid>]
```

The cause is a number, one of the `CAUSE_` constants in
[`world_tools.calx`](../../sdk/world_tools.calx).

A plugin call may write 128 lines to the log, so one poll logs no more than 100 changes, and
after a big explosion or edit the log catches up over the next polls. For a busy world, write
the changes to a file or a database instead.

The cursor is saved only after a page is logged. The server keeps at most 262,144 changes or
32 MiB per watched world and drops the oldest past that; a page then reports them as missed.
After a restart a kept cursor always reads as an unknown number missed, with the page starting
at the oldest change kept, so a few changes can be logged twice across a restart. Keeper logs
a warning when it missed some. The log is a written record
for operators; it is not kept as plugin data and cannot by itself roll a block back (the queued
edit's undo rows can, within their limits below).

## The demo edit and its undo

`/keeper demo` queues a `world_edit` of one block at the low corner. Edits replace blocks
without dropping what they held, load the chunks they need as they reach them, and go on if the
plugin unloads; a block that is not the expected one, or that another plugin's guard refuses,
is left alone and counted as a conflict in the `keeper edit ... done` log line. The undo rows
are kept for 12,000 ticks after the edit ends, so `/keeper undo` only works while they remain
(and Keeper forgets them as soon as it queues the undo). One plugin may hold at most 64 MiB of
edits and undo rows in a world. Each undo row names the block the edit left, so the undo doesn't
overwrite what someone else built there in the meantime. Keeper remembers only the last demo edit.

## Tests

`src/test/plugin_keeper.calx` builds this sample as native and WebAssembly plugins, starts each
on a loopback flat world with the box narrowed to `0,-60,-2` to `4,-57,2`, and checks:
a player block break inside the box is refused while one outside succeeds, `/keeper demo`
places the gold block and the change log names Keeper as its cause, `/keeper undo` restores
the air it replaced, 300 changes at once are all logged, and naming another world in the config
takes the old box down. See [Testing a plugin](../../../docs/plugins/testing.md).
