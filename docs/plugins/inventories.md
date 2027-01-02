---
title: Inventories
description: Reading and changing players' inventories, making custom items and what they do, and opening containers backed by no block.
---

# Inventories

A plugin gets a player's inventory with `player_inventory` and reads and writes it a slot at a time. Item stacks cross the ABI as NBT, the way vanilla saves them: a compound with `id`, `count` and optional `components`. An empty slot is empty bytes. A [live instance](live-instance.md#menus) can open menus whose slots it keeps itself, for clients with a mod too.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "handsfree", name: "Hands free", version: "0.1.0")
pub struct HandsFree {
    join: Join
}

const OFF_HAND: u32 = 40

// Players join with an empty off hand. What was there moves to the first
// free hotbar slot, if there is one.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let bag = try ctx.player_inventory(player)
    let held = try ctx.inventory_get(bag, OFF_HAND)
    if held.is_empty() { return }
    for slot in 0u32..9 {
        if (try ctx.inventory_get(bag, slot)).is_empty() {
            try ctx.inventory_set(bag, slot, held)
            try ctx.inventory_set(bag, OFF_HAND, [])
            return
        }
    }
}
```

The plugin requests `events` and `world_write` in `plugin.toml`, which are granted on request.

A play custom payload handler can use `crafting_transfer` to place complete sets in the player's open vanilla crafting table. The server uses the player's existing stacks, commits the inventory and grid together, and can report whether it applied the transfer.

## Player inventories

A player's inventory has 41 slots: 0 to 8 the hotbar, 9 to 35 the rest, 36 to 39 the feet, legs, chest and head, and 40 the off hand. The handle from `player_inventory` is good for the rest of the call. Writes are queued and applied in order when the handler returns, and later reads in the same call already see them.

| Call | Returns | Fails with |
| --- | --- | --- |
| `player_inventory(player)` | The player's inventory. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | The number of slots, 41. | `stale_handle` for a handle from another call or a player who left. `out_of_region`. `conflict` for a [discarded menu edit](#virtual-containers). |
| `inventory_get(inventory, slot)` | The stack in a slot as NBT, or empty bytes for an empty slot. | `bad_argument` for a slot past 40. `stale_handle`, `out_of_region`. `conflict` as in `inventory_size`. |
| `inventory_set(inventory, slot, item)` | Puts a stack in a slot, or clears it for empty bytes. Needs `world_write`. | `bad_argument` for a slot past 40, a stack without a string `id`, or components that don't match their codecs. `bad_layout` if `item` isn't NBT. `conflict` after `player_drop_slot`, `player_drop_stack`, `player_grant_items` or `player_item_transaction` in the same call. `stale_handle`, `out_of_region`. |

These calls work on other inventories too: the one a `"container_open"` handler gets, which can be changed, the read-only ones `"inventory_click"`, `"virtual_menu"` and `"container_close"` give (`denied` for `inventory_set`), and a [virtual container](#virtual-containers) while the call that opened it runs. Those have their own sizes, so ask `inventory_size`. The snapshots for `reserved_loot` are read-only.

## Inventory recovery

API 1.192 requires an [explicit grant](capabilities-and-budgets.md#capabilities) of `recovery_read` for every call. Check `available(ctx)` in `calcite.recovery`. Submit `Recovery.capabilities()` to check the limits and permissions. A `recovery_query` or `recovery_apply` ticket belongs to this plugin. Poll `recovery_result` on a later tick. The SDK reads the immutable reply in pages of up to 1 MiB. `none` means pending.

```calx
import calcite.{AbiError, GlobalCtx, Uuid}
import calcite.recovery.{Recovery, Reply, poll}

pub fn inspect(ctx: GlobalCtx, uuid: Uuid) -> i64 ! AbiError {
    let query = try Recovery.inventory(uuid)
    return try query.submit(ctx)
}

pub fn result(ctx: GlobalCtx, ticket: i64) -> Reply? ! AbiError {
    return try poll(ctx, ticket)
}

pub fn select_slot(ctx: GlobalCtx, reply: Reply, operation: i64, slot: i32) -> i64 ! AbiError {
    let before = try reply.inventory()
    var after = try before.contents()
    after.selected = slot
    let change = try Recovery.replace(before, operation, after)
    return try change.submit(ctx)
}
```

Use `inspect` with the player's UUID. Call `select_slot` only after staff authorization and an `ok` reply. Keep the original snapshot for comparison. It includes 41 slots, 27 ender chest slots, selection and exact XP. Empty slots are empty compounds. Close the menu and clear the cursor and crafting grid first. Take a fresh snapshot after a conflict, reconnect, respawn or world change. A capture can reach 4 MiB. A player transaction must fit 256 KiB.

Writes also require `recovery_write`, `world_write` and `action_audit`. Compensation requires both `compensation` and `recovery_compensate`. Save the exact request with a new, increasing operation number. A ticket only confirms queuing. After a lost reply, query `Recovery.receipt(Target.Player(uuid), operation)` before retrying. Treat an unknown outcome as unresolved. Use `Recovery.undo` with a fresh number and the exact committed result. An `unavailable` reply with `busy`, `prior_save` or `backpressure` changed nothing, so submit the same request again a little later. The server keeps every number for good, but lets go of the details of old results when it needs the room. `expired` means the request is over and is never carried out again, so save the results you need.

For offline compensation, persist the request in your plugin. `Recovery.grant_on_join` uses the last confirmed, settled online snapshot and requires uninterrupted watching. The queue is held in memory. For `queued` or `pending`, check the receipt after the player signs in. If the server is busy saving as they join, the grant waits for their next join.

Each plugin can use its latest eligible snapshot for each of the last 2048 players it checked. After a gap or eviction, `unavailable` with `checkpoint` means you need a fresh online snapshot of that player.

### Reading inventory history

Call `begin_history` once. Both `recovery_watch` and `Recovery.history()` require `recovery_read`, `recovery_history` and `action_audit`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recovery.{Recovery, watch}

pub fn begin_history(ctx: GlobalCtx) ! AbiError {
    try watch(ctx, true)
}

pub fn read_history(ctx: GlobalCtx, saved_through: i64?) -> i64 ! AbiError {
    let query = try Recovery.history(0, 64, saved_through)
    return try query.submit(ctx)
}
```

On a later tick, save a settled snapshot and its `cursor` for each authenticated player you track. Call `read_history(ctx, none)` and poll the ticket. Decode `ok` and `gap` with `reply.history()`.

Replay each player’s rows after their cursor. In `inventory_change`, `changes` gives the committed `before` and `after` values, including XP. Keep separate writes to the same slot in one tick. Use `transaction` to link known transfers.

`counterparts` lists the other slots in a transfer. If only the container changed, `inventory_peer` keeps the player’s revision and `changes` is empty. Match `inventory_drop` by `transaction` to find the dropped item’s `item_uuid`. In `editors`, `editor` identifies a plugin that changed an accepted action. `actor` still identifies the player.

- For `inventory_gap` or `row.needs_baseline`, pause that UUID until your plugin saves a fresh snapshot. Match subsequent rows against its `history_epoch` and `gap_id`.
- If `page.missed` is nonzero or `page.epoch` changes, take fresh snapshots for all tracked players, even on an empty page. Snapshots cannot reconstruct missing rows.

Zero resumes at this plugin’s last acknowledgement. Deduplicate by `row.id`. Save the entire page and any required snapshots before passing `some(page.through)` on the next call.

A death record alone cannot prove what is still missing. Only `committed` confirms a player edit. For `uncertain`, check the original receipt and withhold any repeat grant.

Read every page of `Recovery.lineage` for this world and death. After respawn, a destroyed drop can become eligible only after a successful full save with `save-all flush`. An autosave or plain `save-all` does not confirm the loss. With uninterrupted tracking, use `Recovery.claim` once per original slot with the same components and the exact positive `eligible` count. Stop on a gap or a change of epoch. Plugin items, containers and stacks that may hold other items remain in the history. Their disappearance alone gives no recovery credit. The server remembers a limited number of deaths in each world, so claim soon. An older death reports `gap`, and a `forgotten` row means that nothing more of it can be credited.

For immediate mob rewards, match `entity_death.event_id` to `entity_death_result.death_event` in the same epoch. Only `recorded` confirms the reported insertions, refusals and XP merges. Missing or `unknown` results prove nothing. Never grant items based on these rows.

## Custom items

Register the type during load, with the `registries` capability. Both native and Wasm plugins can use the same SDK. The server saves `smith:charm`. A vanilla client sees an emerald unless a resource pack supplies the custom model. Set `creative: false` for an item players should only receive from the server.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{plugin}
import calcite.combat_items.{AttackRange, BlocksAttacks, DamageReduction}
import calcite.item_types.{ItemType, register_private_component}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Part}
import std.nbt.{Tag}

@plugin(id: "smith", name: "Smith", version: "0.1.0")
pub struct Smith {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try register_private_component(ctx, "charges", Tag.String("int"))
        var charm = ItemType { base: "minecraft:emerald", max_stack: 1, creative: false }
        charm.components.insert("smith:charges", Tag.Int(7))
        _ = try charm.register(ctx, "charm")
    }
}

pub fn make_charm(ctx: RegionCtx) -> List<u8> ! AbiError {
    var item = try new_item("smith:charm")
    try item.named("Aurora")
    try item.model("smith:aurora")
    try item.glint(true)
    return try item.build(ctx)
}

pub fn spend(ctx: RegionCtx, stack: List<u8>) -> List<u8>? ! AbiError {
    if stack.is_empty() { return none }
    var item = try edit_item(ctx, stack)
    if item.item_id() != "smith:charm" { return none }
    let Tag.Int(n) = try item.component(ctx, "smith:charges") else return none
    if n < 1 { return none }
    try item.set("smith:charges", Tag.Int(n - 1))
    return some(try item.build(ctx))
}

pub fn parry(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    var reach = (try AttackRange.read(ctx, item)) ?? AttackRange()
    var guard = (try BlocksAttacks.read(ctx, item)) ?? BlocksAttacks()
    reach.max_reach = 4.0f32
    guard.damage_reductions = [DamageReduction { factor: 0.5f32 }]
    try reach.set(mut item)
    try guard.set(mut item)
    return try item.build(ctx)
}
```

In one region callback, pass the current slot from `inventory_get` to `spend`. Only call `inventory_set` if it returns `some`. `build` checks the whole stack without touching the inventory. Never write back a snapshot from an earlier callback.

`change` inspects the patch. `component` reads the effective value. `unset` masks a default, `reset` restores it, and `copy_component` transfers one resolved value. Use `set` for any saved component its codec accepts. `Tool` rules resolve speed and drops separately in order. `modifier` replaces one attribute and ID pair. `on_consume` appends an effect.

With API 1.142, `components(ctx)` ([`item_defaults`](api/inventory.md#item_defaults)) returns all effective values, including inherited ones. `item_defaults` returns `wrong_phase` in `on_load`, both on the first load and on plugin reload. `changed_keys()` lists just the edits, including removals. `overridden` checks whether the value differs from the default.

`with_changes` copies selected edits into a new stack and checks the whole result. The filter gets full IDs. Selecting `minecraft:enchantments` or `minecraft:stored_enchantments` also copies the inactive enchantments for that component. `matches_without` ignores the listed components and, with a final `true`, the count. If the list names an unknown component, `matches_without` returns `not_found`. Item type and inactive enchantments still count.

`parry` sets the normal maximum reach to four blocks and halves the damage of eligible hits while blocking. An item without `attack_range` uses the player's `entity_interaction_range`. After `parry` it uses the component's values instead, with a hitbox margin of 0.3 and a creative reach of 5. `read` includes inherited values and returns `none` for an absent component. `set` replaces just that component. All matching rules in `damage_reductions` contribute in order. An empty list blocks no damage. Use a `RegistrySet` of `REGISTRY_DAMAGE_TYPE` for `types` or `bypassed_by`, `BlockingWear` for item wear and `SoundEvent` for sounds.

`put_data` and `put_tag` store namespaced, client-visible `custom_data`. Never trust it for charges or ownership. A private component stays on the server and is readable by other server plugins.

Bind an individual stack with `edit.bind_to(ctx, owner)`, where `owner` is the player's UUID. Read it with `edit.bound_to(ctx)` or remove it with `edit.unbind(ctx)`. Save the edited stack. The UUID is visible in `minecraft:custom_data` under `calcite:soulbound`. Use a server with binding support. Older servers treat it as ordinary data.

The owner can move and equip the item, but cannot drop it or store it in a chest. A bound block cannot be placed. A bound boat, minecart, armor stand or painting can, and becomes an ordinary item when broken. It stays on death, even with Curse of Vanishing. A bundle or box containing it is also restricted. Hoppers cannot move it. Binding does not prevent wear or consumption. Operators and plugins with write access can still replace or remove it.

### Tooltips and model data

This example hides enchantments in the tooltip and replaces `strings` with a list containing only `reward`. The resource pack must use that value to change how the item looks. `mark_reward` returns a separate stack and leaves the inventory untouched.

```calx
import calcite.{RegionCtx, AbiError}
import calcite.items.{edit_item, TooltipEdit, ModelDataEdit}

pub fn mark_reward(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    _ = try item.edit_tooltip(ctx, TooltipEdit { hide: [String("enchantments")] })
    _ = try item.edit_model_data(ctx, ModelDataEdit { strings: some([String("reward")]) })
    return try item.build(ctx)
}
```

Call `item.current_tooltip(ctx)` and use `.hides(name)` on the result to check the list of hidden components, regardless of `hide_tooltip`. A component cannot appear in both `hide` and `show`, even under different names such as `enchantments` and `minecraft:enchantments`.

`hide_groups` and `show_groups` take `TooltipGroup` values and can go in the same edit as names. `TooltipGroup.Details` is what the item holds: 17 components, such as `potion_contents`, `banner_patterns`, `map_id` and `written_book_content`. It leaves out `jukebox_playable`, `ominous_bottle_amplifier` and `suspicious_stew_effects`, which you can hide by name. Every other group is one component, and `components()` lists the IDs. To bring back one line of a hidden group, name it in `show` in a later edit. `hides_group(group)` and `hidden_groups()` count a group only when all of it is hidden.

If an edit names an unknown component or asks to hide and show the same one, the item stays as it was. Showing what an item hides by default saves the change on the stack. `item.reset("tooltip_display")` goes back to the default. A hidden line only leaves the tooltip. Clients still get the component, so keep secret data in a private one.

`item.current_model_data(ctx)` reads the effective model data. Only the lists you supply are replaced. Use `[]` to clear one channel. The other channels keep their values in order. New colors use 24-bit RGB. If an edit changes nothing, an absent, removed or inherited component stays that way.

### Names, rarity and lore

`calcite.item_names` gives the name players see. This sends a stack's name in brackets, with its tooltip on hover.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{ItemName}
import calcite.items.{edit_item}
import calcite.kit.{to_bytes}

pub fn show_name(ctx: RegionCtx, player: Player, stack: List<u8>) ! AbiError {
    let item = try edit_item(ctx, stack)
    let name = try ItemName.read(ctx, item)
    try ctx.player_send(player, to_bytes(name.label()), false)
}
```

`text()` is the custom name, else a signed book's title, else the item's own name. For potions, tipped arrows, player heads, compasses with a `lodestone_tracker` and dyed shields, that depends on what's on the stack. A plugin's item goes by its `item_name`, or by its ID without one. If its `base` is one of those, clients can show another name, since they go by what's on the stack.

`styled()` adds the color of the rarity, and italics for a custom name. `hover` is the tooltip alone, for text of your own. It leaves out plugins' components and inactive enchantments, also from stacks inside the item. `custom_data` stays, since clients get it with the item anyway.

Each client shows translated names in its own language. `translation_key()` gives the key of the item's own name. For English text, such as in a log, call `ctx.text_plain(to_bytes(name.text()))`. Like `components`, `ItemName.read` needs API 1.142 and returns `wrong_phase` in `on_load`.

`Rarity.read(ctx, item)` gives the saved rarity, and `Rarity.Epic.set(mut item)` changes it. `name.rarity` counts enchantments too, as the color of the name does, but not inactive ones.

Custom names and lore are in italics unless their text says otherwise. `upright(ctx, text)` turns a `Text` into a tag without italics, for `item.set("custom_name", tag)` or `item.lore_line`. `shown_lore(ctx, item)` gives the lore in the color and italics of the tooltip.

### Composting, spawn eggs and leather

`calcite.item_info` answers what the game knows about an item. This example says how well a stack composts.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_info.{compost_chance}
import calcite.items.{edit_item}

pub fn compost_note(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let chance = try compost_chance(ctx, try edit_item(ctx, stack)) else return String("Doesn't compost")
    return "Adds a layer {i32.saturate(chance * 100.0 + 0.5)}% of the time"
}
```

`compost_chance(ctx, item, level)` is the chance, from 0 to 1, that one item adds a layer to a composter with `level` layers. `none` means that composters don't take the item, and 0 that they take it without ever gaining a layer. Leave out `level` to ask about a composter with one layer: in vanilla, an empty one always gains the first. From 7 layers on, the chance is 0.

The chance follows the stack's `compostable` component and the loaded data packs, also after `/reload`. The call fails with `unsupported` if a data pack makes it depend on more than the composter, such as a score. It needs API 1.176. To pass a block state of your own, call [`item_compost_chance`](api/inventory.md#item_compost_chance).

`spawn_egg(ctx, "minecraft:pig")` gives the ID of a mob's spawn egg, or `none` if it has none. A plugin's egg is found by its ID, `brutes:brute_spawn_egg` for `brutes:brute`, and has to spawn that mob by default. `spawned_type(ctx, item)` reads what a stack spawns.

`shown_color(ctx, item)` gives the color of a dyed item as RGB. Vanilla's leather armor without a dye gives `LEATHER_COLOR`, and any other item without one gives `none`.

### Lore per viewer

`player_item_lore(player, rows)` shows one player different lore on items, without changing the items. In the SDK, fill a `ViewerLore` with `put(ctx, key, lines)` and `send` it from the player's region. Each send replaces everything the plugin showed that player before, and an empty one takes it all away. It lasts until the player disconnects or the plugin reloads.

`key` is the path of one of the plugin's custom items, such as `charm`. To give a line to any other stack, put a key on it with `viewer_key`, which other clients can see, so use it for display only. A key with no lines hides the item's lore. Players in creative mode see the saved lore.

It fails with `denied` for a key in another namespace, and `bad_argument` past 32 keys, 16 lines a key, 256 bytes a line or 8192 bytes in all.

### Items as text

`calcite.item_text` writes an item the way commands do, to keep it in a config file or show an admin what's on it.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_text.{format_item, parse_item}
import calcite.items.{edit_item}

// Such as minecraft:iron_sword[minecraft:damage=5,!minecraft:tool].
pub fn describe(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let item = try edit_item(ctx, stack)
    return try format_item(ctx, item)
}

pub fn three_of(ctx: RegionCtx, text: String) -> List<u8> ! AbiError {
    let item = try parse_item(ctx, text, 3)
    return try item.build(ctx)
}
```

The text has the full ID and the stack's own changes, without the count or the item's defaults. Unlike `hover`, it has plugins' components, private ones too, so don't show it to players who shouldn't see them.

`parse_item` reads what `/give` does, such as `iron_sword[damage=5,!tool]`, and checks the finished stack. It returns `not_found` for an unknown item and `bad_argument` for anything else it can't read. `format_item` returns `unsupported` if the text couldn't give back the same stack. That's the case with inactive enchantments, a NaN in the data or more than 64 KiB of changes.

### Food, drinks and equipment

`calcite.consumables` sets what happens when an item is used up. `tonic` makes a drink that takes half a second. It cures poison, then gives speed half of the time, and starts a cooldown of ten seconds.

```calx
import calcite.{AbiError, REGISTRY_MOB_EFFECT, RegionCtx}
import calcite.consumables.{Consumable, ConsumeEffect, Food, UseAnimation, UseCooldown}
import calcite.items.{ItemEffect, new_item}
import calcite.registry_sets.{RegistrySet}
import calcite.sounds.{SoundEvent}

pub fn tonic(ctx: RegionCtx) -> List<u8> ! AbiError {
    var poison = RegistrySet.empty(REGISTRY_MOB_EFFECT)
    _ = try poison.add(ctx, "poison")
    let drink = Consumable {
        seconds: 0.5f32, animation: UseAnimation.Drink, particles: false,
        sound: some(SoundEvent.Named("item.honey_bottle.drink")),
        effects: [
            ConsumeEffect.Remove(poison),
            ConsumeEffect.Apply([ItemEffect { id: "speed", ticks: 200 }], 0.5f32),
        ],
    }
    let gain = Food { nutrition: 2, saturation: 0.4f32, can_always_eat: true }
    let wait = UseCooldown { seconds: 10.0f32 }
    var item = try new_item("honey_bottle")
    try drink.set(mut item)
    try gain.set(mut item)
    try wait.set(mut item)
    return try item.build(ctx)
}
```

An item without a `Consumable` can't be eaten or drunk. `Food` adds what it gives. Without `can_always_eat`, players who aren't hungry can only start on it in creative mode. The `effects` happen in order at the end. `Apply` gives all its doses or none by a single roll, and the others are `Remove`, `ClearAll`, `Teleport` and `PlaySound`. Without a `sound`, using the item is silent.

`Equippable` in `calcite.equipment` is the whole `equippable` component: the slot, the sounds, the `asset_id`, who can wear the item, and whether dispensers and shears work on it.

`read` and `set` work as they do for `AttackRange`. `item.food`, `item.cooldown` and `item.equip` are shorter ways to set the usual fields. For a custom item's defaults, insert `as_tag()` into `components`. `Consumable.read` returns `unsupported` for an effect with a `hidden_effect`, since it can't keep one. Read such a stack with `item.component`.

### Item abilities

`calcite.item_abilities` turns a click with an item into one action. Subscribe to the events the ability starts from with `@on`: `"player_use_item"` (a right click), `"player_interact_block"`, `"player_interact_entity"` or `"player_swing"`. `ability_input(ctx, e)` reads the event, and gives `none` for an empty hand or a click another handler already took. `claim(ctx, rule)` checks the item, the hand and sneaking, looks at the slot again, and marks the click as handled, so call it before doing anything.

On `player_interact_block`, read `BlockClick.read(e)` from `calcite.item_abilities`. Call `set_block(ctx, false)` to skip the block and let the item try, for example to place a block against a barrel. Call `set_item(ctx, false)` to keep the normal main-hand action, such as opening the barrel, without letting the block take the item or the item place itself.

With the item disabled, the block gets its default main-hand action only if the original stack would normally lead to `TRY_WITH_EMPTY_HAND`. A second flower leaves a full pot alone. A stick with glowstone in the other hand does not set off a charged respawn anchor. Neither adding a candle to a cake nor eating it happens when the candle would have been placed.

Disabling the block leaves the live instance hook in place. It can still open its own menu. On older hosts, `BlockClick.read` treats each missing choice as `true`.

Both choices start at `true` for each hand. A later handler can change either one. The usual checks for sneaking, permission and cooldown still apply. Cancelling stops both parts. A separate `player_use_item` request has its own decision.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.kit.{Event}

@plugin(id: "mender", name: "Mender", version: "0.1.0")
pub struct Mender {
    mend: Mend
}

// Sneak and right-click with an amethyst shard to heal two hearts, every five seconds.
@on("player_use_item")
pub fn mend(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 100 }
    var click = (try ability_input(ctx, e)) else return
    if try click.claim(ctx, rule) {
        try ctx.player_heal(click.player, 4.0f32)
    }
}
```

- `cooldown_ticks` (0 to 72000) shows vanilla's cooldown on the item, and works only with `"player_use_item"`. Claiming a swing keeps the animation. Use `Event.cancel` to hide it from other players. The attack is separate.
- To spend a charge with the cooldown, set `after_use: some(try item.build(ctx))` on the `Ability` rule you pass to `claim` on `player_use_item`. This proposes an edit. Leave the slot alone until the event ends. Use `after_use: some([])` to empty the hand. Omit it to keep the item.
- A click on a block can also send a use. `AbilityGate`, kept per player, lets one ability run once a tick at most.
- Match on the item's ID or a private component, never on its name or lore, which a player can copy.

Other modules help with the rest:

| Module | For |
| --- | --- |
| `calcite.item_cooldowns` | Cooldowns and charges the plugin keeps, shared between items or triggers by `group`. `Cooldowns.claim(tick, rule)` spends a charge and says whether there was one, and `read` says how many are left. One table per player, 64 groups in each. It isn't saved, and doesn't show on the client. |
| `calcite.item_triggers` | `first_trigger(ctx, e, rules)` gives the index of the first rule that matches an event, by item, hand, block, world, permission and so on. It doesn't run anything. |
| `calcite.item_instances` | One-of-a-kind items. Each gets a serial number and a revision in private components and a saved record, and a copy of an old revision is refused. Call it from the global instance only. The module's header explains how to deliver an item safely. |
| `calcite.item_models` | For a build tool: makes the item definitions, models, textures and equipment files of a resource pack (`ModelPack`), which go in the plugin's folder before it's packed. |

### Check image files before packing

`TextureAsset.new` pairs an ID with its PNG. `identifier()` gives the ID, `texture_path()` gives the resource key and `file()` gives the path under the plugin root. `TextureAsset.from_file` infers the usual ID. An explicit second key describes where the client already looks for the image. It cannot redirect the client.

An explicit path must name a PNG under `textures/`, such as `smith:textures/entity/ash.png`. Pass `none` for animation on animal skins and worn equipment. Animation metadata applies to atlas sprites, such as block and item textures.

```calx
import calcite.{AbiError}
import calcite.item_models.{ModelPack, TextureAsset}
import calcite.variants.{SkinVariant}

pub fn check_skin(pack: mut ModelPack, skin: SkinVariant, png: List<u8>) -> List<String> ! AbiError {
    let ash = try TextureAsset.new("smith:entity/wolf/ash")
    try pack.add_texture(ash, png, none)
    return try pack.missing_textures(try skin.textures())
}
```

`SkinVariant.textures()` lists each image once, adults first. `EquipmentLayers.textures()` keeps drawing order. Two body parts can use the same ID with different files. `missing_textures` checks each file once in this namespace. Set `include_external` to `true` to list other namespaces too. The check only sees the files added to this build.

### Equipment sets and stats

`calcite.equipment` reads what a player wears in a `"player_equipment_changed"` handler. `set_count(e, pieces)` counts how many pieces of a set they have on, and `Bonuses` collects up to eight effects and sends them with [`player_equipment_effects`](players.md#gear-bonuses). `calcite.item_stats` adds up a number of the plugin's own, such as crit chance, over what the player wears. The plugin decides what it does.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.equipment.{Bonuses, Piece, Slot, set_count}
import calcite.kit.{Event}

@plugin(id: "goldset", name: "Gold set", version: "0.1.0")
pub struct GoldSet {
    dress: Dress
}

// Two pieces of gold armor give Haste I, all four give Haste II.
@on("player_equipment_changed")
pub fn dress(ctx: RegionCtx, e: Event) ! AbiError {
    if e.get<bool>("unavailable") ?? false { return }
    let worn = try set_count(e, [
        Piece { slot: Slot.Head, item: "minecraft:golden_helmet" },
        Piece { slot: Slot.Chest, item: "minecraft:golden_chestplate" },
        Piece { slot: Slot.Legs, item: "minecraft:golden_leggings" },
        Piece { slot: Slot.Feet, item: "minecraft:golden_boots" },
    ])
    var gains = Bonuses {}
    if worn >= 2 { try gains.offer("minecraft:haste", if worn == 4 { 1 } else { 0 }) }
    try gains.apply(ctx, e)
}
```

### Firework stars and rockets

`copy_star` appends a star’s effect to a rocket. It leaves both slots untouched. If either component is missing or masked, it returns `none`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.fireworks.{FireworkExplosion, Fireworks}
import calcite.items.{edit_item}

pub fn copy_star(ctx: RegionCtx, star: List<u8>, rocket: List<u8>) -> List<u8>? ! AbiError {
    if star.is_empty() or rocket.is_empty() { return none }
    let source = try edit_item(ctx, star)
    var target = try edit_item(ctx, rocket)
    let effect = try FireworkExplosion.read(ctx, source) else return none
    var show = try Fireworks.read(ctx, target) else return none
    show.explosions.push(effect)
    try show.set(mut target)
    return some(try target.build(ctx))
}
```

Create a star with `FireworkExplosion` and a `FireworkShape`. Its `colors` and `fade_colors` keep signed integers, duplicates and order. Set `has_trail` and `has_twinkle` independently. A rocket accepts up to 256 effects. Its `flight_duration` is a setting from 0 to 255. An ordinary rocket inherits 1. An empty `Fireworks` component uses 0.

## Saving container slots

Pass the `Items` list of one block entity to `ItemSlots.read_items`. The codec converts numeric slot values to integers. A missing `Slot` means 0. Only the low 8 bits count, so `-1b` means slot 255. For `minecraft:container`, `ItemSlots.read_container` requires a numeric `slot` and a nested `item`. Supply the capacity (0–256) each time to keep trailing empty slots. Both readers reject malformed rows, duplicate slots and out-of-range indices. The whole list must fit the 2 MiB item NBT limits.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_slots.{ItemSlots}
import calcite.items.{new_item}
import std.nbt.{Tag}

pub fn packed(ctx: RegionCtx, items: Tag) -> List<u8> ! AbiError {
    let slots = try ItemSlots.read_items(ctx, 27, items)
    var box = try new_item("shulker_box")
    try box.set("container", try slots.container(ctx))
    return try box.build(ctx)
}
```

Start with `ItemSlots.empty(size)` or a saved list. `get(slot)` returns a copy or `none`. Both readers preserve saved counts from 1 to 99 even when the item type’s current stack limit is lower. Use `build(ctx)` to check a stack before writing. `set(ctx, slot, stack)` checks the replacement first. Pass `none` to clear it. `items(ctx)` and `container(ctx)` check each stack and emit only occupied slots in ascending order. Neither writes to an inventory.

Use `edit.with_type(ctx, "iron_pickaxe")` for a checked copy with the same count, explicit values and removals. Other components inherit the new type’s defaults. The original stays intact even if the new count limit rejects the copy.

### Items in your own data

`calcite.item_records` turns stacks into bytes for a stored record or a file, and back. `save_items(ctx, items)` takes up to 256 slots, with `none` for an empty one. `load_items(ctx, bytes)` gives back the same list, with its order, length and empty slots. `save_item` and `load_item` do this for one stack. They keep all components, private ones too, what's inside containers, and counts from 1 to 99. That includes a count above the item's limit, which `build(ctx)` refuses, so split it before you put it in a slot.

```calx
import calcite.{AbiError, DATA_OWNER_PLAYER, LIFETIME_SAVED, Player, RegionCtx}
import calcite.item_records.{load_items, save_items}
import calcite.items.{ItemEdit}

pub fn store_backpack(ctx: RegionCtx, player: Player, items: List<ItemEdit?>) ! AbiError {
    try ctx.data_write(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack", try save_items(ctx, items))
}

pub fn backpack(ctx: RegionCtx, player: Player) -> List<ItemEdit?> ! AbiError {
    let record = try ctx.data_read(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack")
    if record.is_empty() { return [] }
    return try load_items(ctx, record)
}
```

Every call works for all the stacks or fails, so you never get part of a list. Saving fails with `bad_argument` if a stack isn't valid, or if the record would exceed 2 MiB or 64 nested containers. `data_write` takes records up to 1 MiB. Loading fails with `bad_layout` if the bytes aren't one NBT tag, `not_found` for an item that isn't registered, such as one from a plugin that's missing, and `bad_argument` for anything else that's wrong with it. Keep the record if loading fails. Both fail with `wrong_phase` before the world has its registries, as in `on_load`.

A record names the game version that saved it, and loading it on another one fails with `unsupported`. After an update, pass `any_version: true` to try anyway. Nothing gets converted, so a stack whose format has changed can fail or come out different. A record with fields that a later version of the SDK added always fails with `unsupported`. Check the result before you replace the record.

## Building stacks without the SDK

| Call | Does | Fails with |
| --- | --- | --- |
| `item_make(item, count, components)` | Builds a stack of `count` of `item`, an item's registry entry, with `components`: a compound of data component patches, as a stack's `components` holds them, where `!` before an ID takes that component away, or empty bytes for none. Returns the stack as NBT, as `inventory_set` takes it. The stack is checked as vanilla checks one made from a command's item argument: each component against its codec, and the count from 1 to the item's stack size. | `bad_handle` for an entry that isn't an item. `bad_argument` for air, a count outside 1 to the stack size, a component type there's none of, a value its codec doesn't take, a plugin component that's sent but never saved, a `custom_data` that sets `"calcite:item"`, a stack that comes to more than 2 MiB of NBT, or `components` that isn't a compound. `bad_layout` if `components` isn't NBT. `wrong_phase` before the world has its registries, as in `on_load`. |
| `item_component(stack, component)` | One data component of a stack as NBT, given the component type's registry entry: the stack's own value, or else its item's default. Empty bytes where neither has it, or for an empty stack. | `bad_handle` for an entry that isn't a component type. `bad_argument` for a stack that doesn't read as one. `bad_layout` if `stack` isn't NBT. `wrong_phase` before the world has its registries. |
| `item_potion(stack)` | Read a stack's potion contents, base effects before delivery and displayed color. This applies no effects. An NBT compound with the saved `contents`, the list `base_effects` and the 32-bit integer `color`. Empty bytes for a missing component or empty stack. | `bad_argument`, `bad_layout`, `wrong_phase` |
| `item_crafting_remainder(item)` | Returns the item one ingredient normally leaves in the crafting grid. One of it is left, with its default components. | `not_found` for no remainder or an unavailable one. `bad_handle` for an invalid or retired item or a different registry. `wrong_phase` during load or before the item registries are ready. |

A water bucket leaves an empty bucket. To have a custom item leave a bowl, set `ItemType.crafting_remainder` to `some(String("minecraft:bowl"))` before registration. A recipe can decide what to keep, as when copying a book. The `minecraft:use_remainder` component applies when using an item.
| `item_parse(text)` | An item written as in a command, such as `minecraft:stick[max_stack_size=5]`, as an NBT compound: `item`, a stack of one, and `read`, how many UTF-16 units of the text it takes up. What comes after the item isn't read. For a text that isn't an item, only `error`, what's wrong with it in English. | `bad_argument` for a text that's too long. `wrong_phase` before the world has its registries. |

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Keep the base effects separate when editing a potion or a tipped arrow. Adding them to the custom list would give the same dose twice. `effects()` lists both in order, before any duration scaling.

```calx
import calcite.potions.{potion_of}

if let info = try potion_of(ctx, stack) {
    var contents = info.contents.copy()
    contents.custom_color = some(0x3366cc)
    try contents.apply(mut edit)
}
```

## The current menu

In a region or server call with inventory access, `current_menu` reads the committed top `slots` and the `carried` stack. Empty slots keep their places. With no container open, `inventory` has the crafting result at 0 and the four inputs at 1 to 4. Use `item` to edit a detached copy. Queued edits appear after they commit. The SDK calls `player_menu_view` once per snapshot.

Check `menu` for the menu ID. A mount's inventory uses `mount` and the player's own crafting grid uses `inventory`. A crafter's `slots` contain only its nine inputs. The result is separate from those slots and is omitted.

```calx
import calcite.menu_view.{MenuDetails, current_menu}

let screen = try current_menu(ctx, player)
if let MenuDetails.Choices(rows) = screen.details {
    if let id = rows.choice() { try ctx.log(LOG_LEVEL_INFO, id) }
}
```

`Choices` lists stonecutting recipes or loom patterns in button order. `choice` returns `none` without a matching row. For a merchant, `hint` is the requested row and `active` is the offer the payment buys, or -1. `Furnace` gives burn time left and cooking time spent. `Brewing` gives time left and fuel. Check each total before dividing.

`MenuDetails.Plain` has no extra data. This includes enchanting and anvil costs, lectern pages, beacon settings and a crafter's disabled slots. Later versions may add more cases. `Brewing` reports `ticks_left`, `total_ticks`, `fuel` and `total_fuel`. A merchant can have up to 4,096 offers within the 1 MiB reply limit. The trades provider's narrower limits on costs, uses and XP do not apply here.

The client can reuse `window` and wrap `state`. Use `same_opening` within one server run. `refresh` fails with `conflict` if the menu changed. `Tracked` gives the view ID and edit revision only to the owning plugin instance. Untracked displays and live instance screens are unavailable.

Try again in a later region call on `wrong_phase`. This can happen during a mob's turn, while a click or recipe is being applied, or while the menu's entities are unavailable. Service, provider and `mob_ai` calls cannot inspect tracked displays, even their own. If an open container gains a `LootTable`, the read returns `conflict`.

## Virtual containers

A plugin can open a container screen that no block backs, for a menu of buttons. Items in it are only shown: a click never moves anything in the menu or the player's inventory, and closing it puts the cursor back, unless the plugin lets players move items in it. These calls need `virtual`, and a player in the calling region.

| Call | Does | Fails with |
| --- | --- | --- |
| `inventory_open_virtual(player, menu, title)` | Opens the screen once the call succeeds and returns its inventory, to fill with `inventory_set` in the same call. `menu` is `minecraft:generic_9x1` to `minecraft:generic_9x6` (9 to 54 slots), `minecraft:anvil` (3) or `minecraft:hopper` (5). `title` is a text component. | `unsupported` for another menu. `bad_handle` for something that isn't a menu. `denied` in a `"container_open"`, `"container_closing"` or `"container_close"` handler. `bad_layout` or `bad_argument` for the title. |
| `inventory_track_virtual(inventory, key)` | In the same call, asks for `"virtual_menu"` events about this screen, and returns its view number. `key` is a number the plugin picks to tell its menus apart. | `bad_argument` for a negative key. `conflict` when it's tracked already. `denied` for another plugin's screen. |
| `inventory_set_virtual_interactive(inventory, put, take)` | In the same call, once the screen is tracked, lets players put items into some slots and take them out of some. `put` and `take` have a bit for each slot, the lowest for slot 0. | `conflict` when it isn't tracked. `unsupported` for an anvil. `bad_argument` for a bit past the last slot. `denied` for another plugin's screen, or one that's open already. |
| `inventory_edit_virtual(player, view)` | A copy of the open screen's slots to change with `inventory_set`. They all change together once the call succeeds. | `stale_handle` when that screen isn't open any more. `denied` for another plugin's. `conflict` when an edit or a close is waiting. |
| `inventory_set_virtual_title(inventory, title)` | Changes the title with such an edit, without closing the screen. | `unsupported` for an anvil or a hopper. `denied` for an inventory that isn't an edit. |
| `inventory_close_virtual(player, view)` | Closes the screen, if it's still the one open. | As `inventory_edit_virtual`. |

If one write to an edit fails, the whole edit is dropped. For a plugin that declares API 1.174 or newer, `inventory_size` and `inventory_get` then return `conflict` for it. For a menu with pages, change the slots and the title on the same edit.

`"virtual_menu"` says when the screen opened, when the player clicked and when it closed. `/menu` opens a row with an emerald in the middle, and clicking it closes the menu:

```calx
import calcite.{AbiError, REGISTRY_MENU, RegionCtx, VIRTUAL_MENU_PHASE_CLICK}
import calcite.attrs.{Owner, command, on, permission, plugin, session}
import calcite.items.{new_item}
import calcite.kit.{Event, Source, Text, tell}

@plugin(id: "menus", name: "Menus", version: "0.1.0")
pub struct Menus {
    use_menu: UseMenu
    open_menu: OpenMenu
    menu: Menu
    clicked: Clicked
}

const MAIN: i64 = 1

@permission("menus.use")
pub struct UseMenu {}

// The menu the player has open, for the clicks in it.
@session(per: Owner.Player)
pub struct OpenMenu {
    pub number: i64 = 0
}

@command("menu", requires: "menus.use")
pub fn menu(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let row = try ctx.id_resolve(REGISTRY_MENU, String("minecraft:generic_9x1"))
    let screen = try ctx.inventory_open_virtual(player, row, try Text.plain("Menu").component(ctx))
    var button = try new_item("minecraft:emerald")
    try button.named("Say hello")
    try ctx.inventory_set(screen, 4, try button.build(ctx))
    try (OpenMenu { number: try ctx.inventory_track_virtual(screen, MAIN) }).put(ctx, player)
}

@on("virtual_menu")
pub fn clicked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if e.get<i64>("key") != some(MAIN) or e.get<u32>("phase") != some(VIRTUAL_MENU_PHASE_CLICK) { return }
    if e.get<i32>("slot") == some(4) {
        try tell(ctx, player, Text.plain("Hello!"))
        try ctx.inventory_close_virtual(player, (try OpenMenu.of(ctx, player)).number)
    }
}
```

It requests `commands`, `events`, `persistence`, `virtual` and `world_write`. [Events](events.md#blocks-items-and-inventories) has more on the phases, and on how `"inventory_click"` can stop a click first. A second click sent before the client saw the first one's result isn't passed on: the server resends the screen instead. On a reserved take-only menu, a burst of shift-clicks received in one tick can still reach distinct, untouched slots. This exception also applies to withdrawals from reserved two-way menus with `reserved_loot_deposits = true`. It never applies to deposits. Each click needs its own approval.

To let players keep items in such a screen, call `inventory_set_virtual_interactive` after `inventory_track_virtual`. For the first two rows of a chest, `put` and `take` are both `(1u64 << 18) - 1`, and every other slot stays a button. Items move there as in a chest, and `"virtual_menu"` comes after each click with the slots as it left them. The items in those slots are the plugin's, so save them at each click. Closing the screen gives players back only what's on the cursor, and `closed` has the slots once more.

## Spending items and giving rewards

With `world_write`, the sender's region command can change inventory slots and give rewards together. For a reward alone, call `reward` without `replace`. In `player_use_item`, only the first handler to set `handled` to true may stage a transaction. It must change the used slot. With `handled` alone the player keeps the item.

This example needs `events` and `world_write`. Sneak and use an amethyst shard to trade one for an apple. A full inventory is an ordinary refusal. Returning `denied` from the handler would count as a plugin fault, so cancel the use and tell the player instead. Cancellation also stops the cooldown.

```calx
import calcite.{AbiError, RegionCtx, STATUS_DENIED}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Event, Text, tell}

@plugin(id: "barter", api: "1.58")
pub struct Barter {
    trade: Trade
}

@on("player_use_item")
pub fn trade(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 20 }
    var click = (try ability_input(ctx, e)) else return
    if not click.matches(rule) { return }
    var stack = try edit_item(ctx, click.stack.copy())
    let left = stack.amount() - 1
    var after = List<u8>()
    if left > 0 {
        stack.set_amount(left)
        after = try stack.build(ctx)
    }
    let apple = try new_item("minecraft:apple")
    var plan = ItemTransaction.new()
    try plan.replace(click.slot, click.stack.copy(), after)
    try plan.reward(try apple.build(ctx))
    let ok(request) = plan.build() else {
        try tell(ctx, click.player, Text.plain("This stack is too large to trade."))
        return
    }
    let ok(last) = ctx.player_item_sequence(click.player) else {
        try tell(ctx, click.player, Text.plain("Your trade record is unavailable."))
        return
    }
    if last == 0x7fffffffffffffff { return }
    if not (try click.claim(ctx, rule)) { return }
    if let err(problem) = ctx.player_item_transaction(click.player, last + 1, request) {
        try Event.cancel(ctx, true)
        if problem.code == STATUS_DENIED {
            try tell(ctx, click.player, Text.plain("Make room in your inventory for an apple."))
        } else {
            try tell(ctx, click.player, Text.plain("Trade unavailable."))
        }
    }
}
```

`replace` compares the full stack, including count and private components. Empty bytes mean an empty slot. Use each slot once. The 262144-byte request limit counts both `before` and `after`, so one large stack can exceed it. Rewards go to slots 0 to 35 after replacements, even in creative.

Success only stages the plan. A command failure, cancellation or any other write to this player's inventory can still discard it without notice. A teleport alone does not. On a successful use, the cooldown applies to the original item.

Start at `player_item_sequence(player)` plus one. Keep one request outstanding per plugin and player. Check the number in a later call and retry the same request with the same number. The server saves the receipt with the inventory. A crash before saving or a backup restore can roll both back. Vanilla drops the receipts when saving. Plugin data, commands and external payments are separate.

### Player equipment

`PlayerEquipment.read` takes the selected hotbar slot, offhand and four armor slots. Set one slot or call `replace_armor` with `ArmorContents`. Omitted pieces are cleared. `clear_armor` keeps the hands. `clear_hands_and_armor` discards all six stacks. Other storage stays untouched. These are inventory edits. Check what fits before replacing an item.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.equipment.{PlayerEquipment, Slot}
import calcite.items.{new_item}

pub fn fit_armor(ctx: RegionCtx, player: Player, sequence: i64) -> bool ! AbiError {
    var gear = try PlayerEquipment.read(ctx, player)
    let armor = try gear.armor(ctx)
    if armor.feet != none or armor.head != none { return false }
    try gear.set(Slot.Feet, some(try new_item("minecraft:iron_boots")))
    try gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    return try gear.stage(ctx, sequence)
}
```

Call `stage` in the same callback with `world_write` and a positive sequence. Use this example in the sender’s command. To adapt it to a handled item use, set `handled` to true and change the used hand in the same transaction before calling `stage`. The example fills two empty slots together. No change gives `false`. If accepted, check `player_item_sequence` in a later call to confirm the transaction.

### Planning a partial transfer

Use `StoragePlan.of` with exact `inventory_get` snapshots from a single player. Choose distinct slots 0 to 35 in the order to use them. Leave reserved slots out. This example tries to fit 80 apples into just three slots.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{new_item}
import calcite.storage_plan.{StoragePlan}

pub fn pack_apples(ctx: RegionCtx, player: Player) -> (u32, ItemTransaction?) ! AbiError {
    let bag = try ctx.player_inventory(player)
    var slots = List<(u32, List<u8>)>()
    for slot in [9u32, 10, 11] {
        slots.push((slot, try ctx.inventory_get(bag, slot)))
    }
    var plan = try StoragePlan.of(slots)
    let packed = try plan.insert(ctx, try new_item("apple"), 80)
    return (packed, try plan.transaction())
}
```

`insert` fills matching stacks before empty slots. The lower of the item's `max_stack_size` and the optional slot limit (1 to 99, default 99) wins. `remove` takes matching items in slot order. Both use the requested quantity, ignore the sample's count and return how many they moved. Private data, nested counts and inactive enchantments must match. `stack(slot)` reads the planned result.

The plan changes no inventory. `transaction()` returns `none` if nothing changed. Otherwise, build the request and submit it with `player_item_transaction` for the same player. Only changed slots are checked against the snapshot. Each snapshot can have up to 262144 bytes. The complete request must still fit the limit above.

### Checking a trade

Use `stock` on the current plan. For matching stacks of 5, 2 and 5 emeralds, `slots` lists the three slot numbers and counts in selection order. With a sample of five, `exact` lists the first and third slot numbers. `units` is 12.

This trade costs seven emeralds and one apple. `quote` tries up to 36 costs in order before fitting up to 36 rewards. Quantities come from the pairs. Zero skips a line.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.storage_plan.{Stock, StoragePlan, StorageQuote}

pub fn lunch(ctx: RegionCtx, plan: StoragePlan) -> (Stock, StorageQuote) ! AbiError {
    let gems = try new_item("emerald", 5)
    let stock = try plan.stock(ctx, gems)
    let costs: List<(ItemEdit, u32)> = [(gems, 7u32), (try new_item("apple"), 1u32)]
    let rewards: List<(ItemEdit, u32)> = [(try new_item("bread"), 4u32), (try new_item("carrot"), 2u32)]
    return (stock, try plan.quote(ctx, costs, rewards))
}
```

`StorageQuote.Missing` gives the unpaid amounts in cost order and skips rewards. `StorageQuote.Overflow` gives the leftovers in reward order. Both keep zeros. `StorageQuote.Fits` includes earlier edits, with `none` for no net change.

The quote leaves the plan unchanged and reserves nothing. Call `build` to check the request size. Submit for the same player and confirm `player_item_sequence` later. A stale slot or a reward bound to someone else can still prevent the trade.

### Editing a whole inventory

`InventoryEdit` in `calcite.storage_plan` plans changes to every slot of one inventory, and `apply` writes them in the same call. Use `of_player` for a player's 41 slots and `read` for any other handle the call can write, such as the one in `"container_open"` or that of a virtual container. It needs `world_write`, but no command and no item use. Declare API 1.56 or newer: an older version hides inactive enchantments from the plugin, and an edit could lose them. To edit a tracked menu, declare API 1.174 or newer.

```calx
import calcite.{AbiError, Inventory, Player, RegionCtx}
import calcite.items.{new_item}
import calcite.storage_plan.{InventoryEdit}

/// Takes the whole price or nothing.
pub fn charge(ctx: RegionCtx, player: Player, price: u32) -> bool ! AbiError {
    var bag = try InventoryEdit.of_player(ctx, player)
    if (try bag.take(ctx, try new_item("emerald"), price)) != price { return false }
    _ = try bag.apply(ctx)
    return true
}

/// Puts bread in a container. Returns how much went in.
pub fn restock(ctx: RegionCtx, chest: Inventory) -> u32 ! AbiError {
    var edit = try InventoryEdit.read(ctx, chest)
    let put = try edit.add(ctx, try new_item("bread"), 200)
    _ = try edit.apply(ctx)
    return put
}
```

| Method | Does |
| --- | --- |
| `add(ctx, item, n)` | Puts items on matching stacks first, then in empty slots. Returns how many went in. |
| `take(ctx, item, n)`, `take_anywhere(ctx, item, n)` | Takes matching items in slot order. Returns how many came out. Only `take_anywhere` also looks at armor and the off hand. |
| `clear_type(id)`, `clear_exact(ctx, item)` | Clears the slots with this item, whatever its data, or only those whose whole stack is equal, its count too. |
| `clear()`, `clear_storage()` | Clears every slot, or every storage slot. |
| `set(slot, stack)`, `set_contents(stacks)`, `set_storage_contents(stacks)` | Replaces one slot, all of them or only storage. A shorter list clears the rest. A longer one fails with `bad_argument`. |
| `stack(slot)`, `contents()`, `storage_contents()`, `stock(ctx, item)` | Reads the inventory with the planned changes. |

Storage means slots 0 to 35 of a player and every slot of any other inventory. `add`, `take`, `clear_type`, `clear_exact` and `stock` keep to it. Items match and stack as in `StoragePlan`. A stack that's larger than its item allows stays as it is until something takes from it. `of_player` reserves the last five slots for equipment. Only a plan from `of_player` can be used with `transaction()`. `read` treats every slot as storage by default, even on an open hopper with 41 slots. Pass `storage` to say how many of the first slots are storage, and `maximum` to cap the stacks that `add` makes.

`apply` writes every changed slot or none. It fails with `conflict` if this call has changed one of them since it was read, with `denied` for a read-only inventory and with `bad_argument` for a bound item that can't go there. An edit from an earlier call fails with `stale_handle`. If the server refuses a write to a player's inventory after it took an earlier one, `apply` panics instead. That stops the handler, drops everything it changed and counts as a [fault](capabilities-and-budgets.md#faults) of the plugin, so don't plan a bound item for anyone but its owner. For a receipt, pass `transaction()` to `player_item_transaction` instead.

If a write to a tracked menu fails, the server discards that edit. `inventory_size` and `inventory_get` then return `conflict` for its handle if the plugin declares API 1.174 or newer. An older plugin still reads the discarded stacks. Start another edit in a later call.

Don't move items between a player and a container in `"container_open"`. If the container doesn't open, its changes are dropped and the player's aren't. The same goes for a virtual container whose screen closes first. For a container nobody is opening, use [`Edit.set_slot`](worlds-and-blocks.md#put-items-back-into-a-container). It checks and sets each slot on its own, so only part of a change may land.

## Dropping items from a command

With `world_write`, an ordinary player command can queue one drop for the sender only. `drop_selected` uses `player_drop_slot` on the selected hotbar slot (0 to 8).

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_drops.{WHOLE_STACK, drop_selected}

pub fn drop_hand(ctx: RegionCtx, player: Player, request: i64) ! AbiError {
    try drop_selected(ctx, player, request, WHOLE_STACK)
}
```

Use `drop_slot` or `drop_equipment` for other slots. Slots 9 to 35 hold the rest of the inventory, 36 to 39 cover feet, legs, chest and head, and 40 is the off hand. `drop_stack` uses `player_drop_stack` to throw a supplied stack without taking anything from the inventory. Soulbound items and boxes containing them cannot be dropped.

A successful call only queues the drop. A failed command, a failure reply or an unknown command discards it. Both `item_drop` and `entity_spawn` must allow the drop. A veto or a change to the source prevents removal. So does a sender who has moved, changed world, game mode or selected slot, or opened or closed a menu since the call, also where the same command did it. The sender of a command whose drop is refused sees that it failed and none of its replies, but its other changes stand. Editing the offered count changes only how many items appear in the world.

Subscribe to `player_drop_result` in the region with `events` and `world_write`. Use `DropResult.read(e)` to check `.reason`, `.slot`, `.removed`, `.emitted` and `.entity`. The reason is `Dropped`, `Denied`, `Changed`, or `Other("vanished")` where a handler of `item_drop` set `spawns` to false: the stack has left the inventory and no item appeared. Choose a positive `request` number to match the result. A plugin reload or a lost player session can prevent delivery. The server can also skip the result when the event budget runs out. Retrying with the same number can drop items twice.

## Menus over anything

A call in the [server scope](calling-the-host.md) can open a menu over anything with slots: a player's inventory or ender chest, a chest in the world, or slots the plugin makes up. It's an ordinary menu, so clicks move items, players who open the same one share it, and a `"container_open"` handler can stop it. `/bin` opens a chest that everyone puts things in:

```calx
import calcite.{ServerCtx}
import calcite.attrs.{command, permission, plugin}
import calcite.kit.{Source, Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "bin", name: "Bin", version: "0.1.0")
pub struct Bin {
    use_bin: UseBin
    bin: OpenBin
}

@permission("bin.use")
pub struct UseBin {}

// A number of the plugin's own choice. Whoever opens the same one sees the same items.
const SHARED: i64 = 1

@command("bin", requires: "bin.use")
pub fn open_bin(ctx: ServerCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var over: LinkedMap<String, Tag> = LinkedMap()
    over.insert("container", Tag.Long(SHARED))
    _ = try ctx.menu_open(player, "minecraft:generic_9x3", try Text.plain("Bin").component(ctx), to_bytes(Tag.Compound(over)), [])
}
```

It requests `commands`, `world_write` and `whole_world`. What's in it is gone once the last player closes it. `"container_close"` has the slots, for a plugin that keeps them.

| Call | Does |
| --- | --- |
| `menu_open`, `menu_close` | Opens a menu when the call returns, and closes the one a player has. An anvil, a workbench and other menus that work by themselves need nothing to be over, and a merchant's takes `offers`. |
| `menu_leave` | Closes a menu without telling the client, which shows it until the next one opens. The mouse pointer stays where it is. |
| `menu_info` | The menu a player has open. |
| `menu_set_title`, `menu_refresh` | Changes its title, and sends the player everything in it again. |
| `menu_property`, `menu_set_property` | A number it shows, such as an anvil's cost. |
| `menu_set_offers` | What a merchant's menu the plugin opened sells. |
| `inventory_find`, `inventory_read` | The inventory of anything that has one, and all its slots in one call. A container that the same call placed can be filled. |
| `container_revision` | Whether a container of the plugin's changed since it last looked. |
| `player_select_slot` | Has a player hold another hotbar slot. |
| `player_cooldown`, `player_set_cooldown` | How long a player can't use an item again. |
| `item_upgrade` | An item saved by an older version of the game, as this one saves it. |
| `item_to_packet`, `item_from_packet` | An item as a packet to a client has it, for plugins that write or read packets themselves. |
| `tag_entries` | What's in a tag, such as every log. |

These events come before something happens in a menu or to an item, and a handler can stop it or change it:

| Event | When |
| --- | --- |
| `"menu_drag"`, `"creative_slot"`, `"trade_select"` | A player drags over slots, puts an item in a slot in creative mode, or picks a merchant's offer. |
| `"menu_result"` | A grid, an anvil, a grindstone or a smithing table has made something. |
| `"container_closing"` | A menu is about to close with everything still in it. A handler that takes something out keeps it. |
| `"inventory_close"`, `"swap_hands"` | A player closes their own inventory, or swaps what's in their hands. |
| `"item_damage"`, `"item_break"`, `"item_mend"` | An item wears, breaks or is mended by experience. |
| `"item_move"`, `"hopper_pickup"` | A hopper, a dropper or a crafter moves an item, or a hopper takes one off the ground. |
| `"furnace_burn"`, `"furnace_start"`, `"furnace_smelt"`, `"furnace_extract"` | A furnace lights its fuel, starts on an item or is done with it, or a player takes what it made. |
| `"brew_fuel"` | A brewing stand takes blaze powder. |
| `"enchant_offers"`, `"enchant_item"` | An enchanting table shows its offers, or a player takes one. |

## Recipes while the server runs

[Registries](registries.md) add recipes as a plugin loads. A call in the server scope can change them later too, and every player's recipe book follows. They last until the server stops or its data packs reload.

| Call | Does |
| --- | --- |
| `recipe_add`, `recipe_remove` | Adds a recipe, written as in a data pack, or takes any away. |
| `recipe_reset` | Back to the data packs' own. |
| `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` | Adds a mix for brewing stands, takes one away, or takes all of them away. A mix can ask the plugin about each stack, with the event `brew_mix`. |
| `recipe_names`, `recipe_read` | Every recipe's ID, and one of them. |
| `recipe_match` | What a grid of items makes. |
| `recipe_book_read`, `recipe_book_change` | The recipes a player knows. |

## Giving a whole kit

`player_grant_items(player, sequence, items)` gives a player several stacks, or none if they don't all fit. It works only in a command the player runs in their own region (`denied` elsewhere) and needs `world_write`.

- `items` is an NBT list of 1 to 36 stacks, at most 262,144 bytes. They go in the hotbar and the 27 slots above it, and nothing drops on the ground. When they don't fit it fails with `denied`, in creative too.
- `sequence` is one more than the number `player_grant_sequence(player)` gives, which starts at 0. Another number fails with `conflict`, so a retried command can't give a kit twice. So does a grant in a call that changed the inventory already.
- The items arrive after the command succeeds, and only if the player's inventory, place and selected slot are as they were. So check in a later command that the number went up before writing down that the kit was claimed.
- The numbers are the plugin's own for each player, and start again when the player reconnects or the server restarts.

Reference: [inventory](api/inventory.md).
