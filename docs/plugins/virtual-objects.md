---
title: Virtual objects
description: Objects that exist only in packets, such as holograms, boss bars and fake blocks, shown to the players a plugin picks.
---

# Virtual objects

A virtual object exists only in the packets some players are sent: blocks shown in place of the real ones, entities, floating text, boss bars and so on. The server keeps no block or entity for it, and only the players it's shown to see it.

None of this works yet. The calls need the `virtual` feature, which the host doesn't offer, and each returns `unsupported`. This page has no example for that reason. Check `has_feature(FEATURE_VIRTUAL)` before relying on it.

## Calls

An object is created hidden, shown to players one at a time, and destroyed for everyone at once. The calls need the `virtual` capability, which is granted on request.

| Call | Does | Fails with |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Creates an object of a `VIRTUAL_KIND_*` kind from an NBT compound, shown to no one yet. Region or global instance. | `unsupported`. |
| `virtual_update(object, spec)` | Changes some of the object's fields and resends it to the players who see it. Region or global instance. | `unsupported`. |
| `virtual_show(object, player)` | Shows the object to a player in the calling region. | `unsupported`. |
| `virtual_hide(object, player)` | Hides the object from a player in the calling region. | `unsupported`. |
| `virtual_destroy(object)` | Removes the object from every player who sees it. Region or global instance. | `unsupported`. |

Not in the host yet: `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `inventory_open_virtual`. They return `unsupported`.

## Kinds

| Kind | Is |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | Blocks shown in place of the real ones. |
| `VIRTUAL_KIND_FAKE_ENTITY` | An entity, display entities included. |
| `VIRTUAL_KIND_HOLOGRAM` | Lines of text floating at a position. |
| `VIRTUAL_KIND_BOSS_BAR` | A boss bar. |
| `VIRTUAL_KIND_SCOREBOARD` | A sidebar, below-name or list objective. |
| `VIRTUAL_KIND_TAB_LIST` | The tab list's header, footer and entries. |
| `VIRTUAL_KIND_DIALOG` | A dialog screen. |
| `VIRTUAL_KIND_CAMERA` | A camera position the player sees from. |
| `VIRTUAL_KIND_WORLD_BORDER` | A world border only that player sees. |

The reference doesn't give each kind's `spec` fields yet.

A container screen with no block behind it is `inventory_open_virtual`, on [Inventories](inventories.md). `player_set_prefix`, on [Players](players.md), also uses the `virtual` capability and works today.

Reference: [virtual](api/virtual.md).
