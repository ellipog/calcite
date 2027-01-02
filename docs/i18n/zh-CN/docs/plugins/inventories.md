---
title: 物品栏
description: 读取和更改玩家的物品栏，制作自定义物品及其功能，以及打开背后没有方块的容器。
---

# 物品栏

插件用 `player_inventory` 获取玩家的物品栏，并逐个槽位读写。物品堆叠以 NBT 形式跨越 ABI，格式与原版保存的相同：一个包含 `id`、`count` 和可选 `components` 的复合标签。空槽位为空字节。[live 实例](live-instance.md#menus)可以打开由它自己管理槽位的菜单，也可用于装有模组的客户端。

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

插件在 `plugin.toml` 中申请 `events` 和 `world_write` 能力，这些能力在申请后即授予。

游戏阶段的自定义负载处理器可以调用 `crafting_transfer`，把整套材料摆入玩家当前打开的原版工作台。服务器使用玩家已有的物品，同时更新物品栏和合成网格，并可返回操作是否成功。

## 玩家物品栏 {#player-inventories}

玩家的物品栏有 41 个槽位：0 到 8 为快捷栏，9 到 35 为其余部分，36 到 39 依次为脚、腿、胸和头，40 为副手。`player_inventory` 返回的句柄在本次调用的剩余时间内有效。写入会排入队列，在处理函数返回时按顺序应用，同一调用中之后的读取已能看到这些写入。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `player_inventory(player)` | 玩家的物品栏。 | `out_of_region`、`stale_handle`。 |
| `inventory_size(inventory)` | 槽位数，即 41。 | 句柄来自其他调用或玩家已离开时返回 `stale_handle`。`out_of_region`。[已放弃的菜单编辑](#virtual-containers)返回 `conflict`。 |
| `inventory_get(inventory, slot)` | 槽位中的堆叠，格式为 NBT；空槽位为空字节。 | 槽位超过 40 时返回 `bad_argument`。`stale_handle`、`out_of_region`。`conflict` 与 `inventory_size` 相同。 |
| `inventory_set(inventory, slot, item)` | 将堆叠放入槽位，传入空字节时清空该槽位。需要 `world_write`。 | 槽位超过 40、堆叠没有字符串类型的 `id`，或组件与其编解码器不匹配时返回 `bad_argument`。`item` 不是 NBT 时返回 `bad_layout`。在同一调用中 `player_drop_slot`、`player_drop_stack`、`player_grant_items` 或 `player_item_transaction` 之后返回 `conflict`。`stale_handle`、`out_of_region`。 |

这些调用也适用于其他物品栏：`"container_open"` 处理函数得到的物品栏，可以更改；`"inventory_click"`、`"virtual_menu"` 和 `"container_close"` 给出的只读物品栏（`inventory_set` 返回 `denied`）；以及[虚拟容器](#virtual-containers)，仅在打开它的调用运行期间有效。它们的大小各不相同，请用 `inventory_size` 查询。`reserved_loot` 的快照为只读。

## 恢复物品栏 {#inventory-recovery}

API 1.192 中的这些调用都要求服主[显式授予](capabilities-and-budgets.md#capabilities) `recovery_read`。用 `calcite.recovery` 中的 `available(ctx)` 检查是否可用，提交 `Recovery.capabilities()` 查看限制和权限。`recovery_query` 或 `recovery_apply` 返回的请求编号仅供此插件使用。在后续游戏刻调用 `recovery_result`。SDK 分页读取内容固定的回复，每页最多 1 MiB。返回 `none` 表示仍在处理。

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

用玩家的 UUID 调用 `inspect`。取得管理人员授权并收到 `ok` 回复后，才能调用 `select_slot`。保留原始快照以供比对，其中包括 41 个物品栏槽位、末影箱的 27 个槽位、当前选中的槽位和精确的经验值。空槽位用空复合标签表示。先关闭菜单，清空光标和合成栏。发生冲突、重新连接、重生或切换世界后，重新获取快照。快照上限为 4 MiB，玩家事务上限为 256 KiB。

写入还需要 `recovery_write`、`world_write` 和 `action_audit`。发放补偿时必须同时设置 `compensation` 并获得 `recovery_compensate` 权限。为每次新操作分配递增的编号，原样保存请求和操作编号。请求编号只表示请求已进入队列。若回复丢失，先查询 `Recovery.receipt(Target.Player(uuid), operation)`，再决定是否重试。结果未知时应保留为待核实状态。调用 `Recovery.undo` 时，使用新操作编号和原样保留的已提交结果。带有 `busy`、`prior_save` 或 `backpressure` 的 `unavailable` 回复表示没有任何更改，请稍后再次提交同一请求。服务器会永久保留每个编号，但在需要空间时会丢弃旧结果的详细内容。`expired` 表示该请求已经结束，并且绝不会再次执行，因此请保存你需要的结果。

向离线玩家发放补偿时，请在插件中持久化请求。`Recovery.grant_on_join` 需要玩家上次在线时已确认且没有待处理变更的最新快照，同时要求历史记录连续无中断。队列保存在内存中。若结果为 `queued` 或 `pending`，请在玩家登录后查询回执。如果玩家加入时服务器正忙于保存，授予会等到其下次加入。

每个插件可使用最近查询的 2048 名玩家各自最新的有效快照。历史记录中断或快照被移除后，如果返回 `unavailable` 且原因为 `checkpoint`，请在该玩家在线时重新获取其快照。

### 读取物品栏历史 {#reading-inventory-history}

调用一次 `begin_history`。`recovery_watch` 和 `Recovery.history()` 都需要 `recovery_read`、`recovery_history` 和 `action_audit` 权限。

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

在后续游戏刻，为跟踪的每名已通过身份验证的玩家保存没有待处理变更的快照及其 `cursor`。调用 `read_history(ctx, none)` 并轮询票据。用 `reply.history()` 解析 `ok` 和 `gap` 两种回复。

对每名玩家，只重放其游标之后的记录。`inventory_change` 中的 `changes` 给出已提交变更的 `before` 和 `after` 值，包括经验值。同一游戏刻内对同一槽位的多次写入要分别保留。用 `transaction` 关联已知的转移记录。

`counterparts` 列出转移涉及的其他槽位。如果只有容器发生变化，`inventory_peer` 保留玩家的修订号，`changes` 为空。通过 `transaction` 匹配 `inventory_drop`，即可获取掉落物的 `item_uuid`。在 `editors` 中，`editor` 标识修改了已生效操作的插件，`actor` 仍指玩家。

- 遇到 `inventory_gap` 或 `row.needs_baseline` 为真时，暂停重放该 UUID 的记录，直到你的插件保存新快照。核对后续记录的 `history_epoch` 和 `gap_id` 是否与该快照一致。
- 若 `page.missed` 不为零或 `page.epoch` 发生变化，即使页面为空，也要为所有跟踪的玩家重新采集快照。快照无法还原缺失的记录。

起始值为零时，从本插件上次确认的位置继续。按 `row.id` 去重。保存整页记录和所有必需的快照后，再在下次调用时传入 `some(page.through)`。

仅凭死亡记录无法确定哪些物品仍然缺失。只有 `committed` 能确认玩家数据修改成功。若结果为 `uncertain`，请查询原操作的回执，暂勿再次发放物品。

读取该世界中这次死亡的所有 `Recovery.lineage` 分页。玩家重生后，只有通过 `save-all flush` 成功完成全量保存，才能确认掉落物被销毁造成的损失。自动保存或单独执行 `save-all` 都不够。若追踪从未中断，请按原槽位分别调用一次 `Recovery.claim`，保持物品组件一致，并严格使用 `eligible` 给出的正数数量。如有记录缺失或纪元变化，立即停止。 插件物品、容器和可能包含其他物品的物品堆仍会保留在历史记录中。仅凭它们消失这一点不能恢复物品。服务器在每个世界中只记住有限数量的死亡，因此请尽快申领。较早的死亡会返回 `gap`，而 `forgotten` 行表示该次死亡不再有任何物品可以补偿。

对于生物死亡时立即生成的奖励，请在同一纪元内将 `entity_death.event_id` 与 `entity_death_result.death_event` 对应起来。只有 `recorded` 能确认所记录的生成、拒绝和经验球合并结果。结果缺失或为 `unknown` 时无法确认。切勿依据这些记录发放物品。

## 自定义物品 {#custom-items}

加载时使用 `registries` 能力注册类型。原生插件和 Wasm 插件使用同一套 SDK。服务器保存的是 `smith:charm`。如果没有资源包提供的模型，原版客户端会显示绿宝石。仅由服务器发放的物品应设置 `creative: false`。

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

在同一次区域回调中，将 `inventory_get` 读取的当前物品传给 `spend`，仅在返回 `some` 时调用 `inventory_set`。`build` 验证整组物品，不修改背包。请勿写回上一次回调的快照。

`change` 检查修改记录，`component` 读取实际生效的值。`unset` 屏蔽默认值，`reset` 恢复默认值，`copy_component` 复制一个解析后的值。`set` 可设置编解码器支持的持久化组件。`Tool` 按顺序分别判断挖掘速度和掉落资格。`modifier` 替换一个属性与 ID 的组合，`on_consume` 追加一个效果。

从 API 1.142 起，`components(ctx)` ([`item_defaults`](api/inventory.md#item_defaults)) 返回所有生效的值，包括继承的默认值。`item_defaults` 在加载回调中会返回 `wrong_phase`，首次加载或重新加载插件时的 `on_load` 都是如此。`changed_keys()` 只列出修改过的组件，包括已移除的组件。`overridden` 检查当前值是否与默认值不同。

`with_changes` 将选中的修改复制到新的物品堆中，并检查整个结果。筛选函数收到的是完整 ID。选中 `minecraft:enchantments` 或 `minecraft:stored_enchantments` 时，也会复制对应组件中未激活的附魔。`matches_without` 忽略列出的组件，最后一个参数为 `true` 时也忽略数量。如果排除列表包含未知组件，`matches_without` 会返回 `not_found`。仍会比较物品类型和未激活的附魔。

`parry` 将普通攻击的最大距离设为四格，并在格挡时将符合条件的攻击伤害减半。没有 `attack_range` 的物品使用玩家的 `entity_interaction_range`。经过 `parry` 后改用该组件的值，碰撞箱边距为 0.3，创造模式的攻击距离为 5。`read` 会读取继承的值，若组件不存在则返回 `none`。`set` 只替换该组件。`damage_reductions` 中所有匹配的规则都会依次生效。列表为空时不会减免伤害。`types` 或 `bypassed_by` 使用 `REGISTRY_DAMAGE_TYPE` 的 `RegistrySet`，物品损耗使用 `BlockingWear`，音效使用 `SoundEvent`。

`put_data` 和 `put_tag` 将带命名空间的数据存入客户端可见的 `custom_data`。请勿依赖这些值判定剩余次数或所有权。私有组件只保留在服务器上，其他服务器插件也可读取。

使用 `edit.bind_to(ctx, owner)` 将单个物品堆绑定到玩家的 UUID。用 `edit.bound_to(ctx)` 查看绑定，用 `edit.unbind(ctx)` 解除绑定。记得保存编辑后的物品堆。UUID 在 `minecraft:custom_data` 的 `calcite:soulbound` 字段中可见。不支持此功能的旧版服务器只会把它当作普通数据。

所有者可以移动和装备物品，但不能丢弃物品或将它放入箱子。绑定的方块无法放置。绑定的船、矿车、盔甲架和画可以放置，被破坏后会变成普通物品。即使有消失诅咒，死亡后也能保留该物品。装有它的收纳袋和盒子同样受限，漏斗也无法移动它。绑定不会阻止消耗或耐久损失。管理员和有写入权限的插件仍可替换或移除物品。

### 物品提示和模型数据 {#tooltips-and-model-data}

这个示例会隐藏物品提示中的附魔信息，并将 `strings` 替换为只含 `reward` 的列表。资源包需要使用这个值，物品的外观才会改变。`mark_reward` 返回一组独立的物品，不修改背包。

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

调用 `item.current_tooltip(ctx)` 后，用返回值的 `.hides(name)` 检查某个组件是否在隐藏列表中。结果不受 `hide_tooltip` 影响。同一组件不能同时出现在 `hide` 和 `show` 中，即使用 `enchantments` 和 `minecraft:enchantments` 这样的不同写法也不行。

`hide_groups` 和 `show_groups` 接受 `TooltipGroup` 的值，可以与名称放在同一次编辑中。`TooltipGroup.Details` 表示物品的内容，共 17 个组件，例如 `potion_contents`、`banner_patterns`、`map_id` 和 `written_book_content`。它不包括 `jukebox_playable`、`ominous_bottle_amplifier` 和 `suspicious_stew_effects`，这些可以按名称隐藏。其他每个组只有一个组件，`components()` 会列出 ID。要重新显示已隐藏组中的某一行，请在之后的编辑中将它的名称写入 `show`。只有整组都已隐藏时，`hides_group(group)` 和 `hidden_groups()` 才会计入该组。

如果一次编辑中有未知组件，或要求同时隐藏和显示同一个组件，物品会保持原样。显示物品默认隐藏的内容时，这项修改会保存在物品堆上。`item.reset("tooltip_display")` 可恢复默认值。隐藏的行只是不再出现在物品提示中，客户端仍会收到该组件，因此请将机密数据放在私有组件中。

`item.current_model_data(ctx)` 读取实际生效的模型数据。只会替换你指定的列表。传入 `[]` 可清空对应的通道，其他通道的值和顺序保持不变。新颜色使用 24 位 RGB。若编辑没有改变任何值，原本不存在、已移除或从默认值继承的组件会保持原状。

### 名称、稀有度和说明 {#names-rarity-and-lore}

`calcite.item_names` 提供玩家看到的名称。这个示例发送带方括号的物品堆名称，鼠标悬停时显示物品提示。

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

`text()` 返回自定义名称，没有时返回成书的标题，再没有时返回物品本身的名称。药水、药箭、玩家头颅、带有 `lodestone_tracker` 的指南针和染色盾牌的名称取决于物品堆上的数据。插件的物品使用它的 `item_name`，没有时使用 ID。如果它的 `base` 是上述物品之一，客户端可能显示另一个名称，因为客户端依据的是物品堆上的数据。

`styled()` 会加上稀有度的颜色，并将自定义名称设为斜体。`hover` 只包含物品提示，可用于你自己的文本。它不含插件的组件和未激活的附魔，物品内部的物品堆也是如此。`custom_data` 会保留，因为客户端本来就会随物品收到它。

每个客户端都用自己的语言显示可翻译的名称。`translation_key()` 返回物品本身名称的翻译键。需要英文文本时，例如写入日志，请调用 `ctx.text_plain(to_bytes(name.text()))`。与 `components` 一样，`ItemName.read` 需要 API 1.142，并且在 `on_load` 中返回 `wrong_phase`。

`Rarity.read(ctx, item)` 返回保存的稀有度，`Rarity.Epic.set(mut item)` 可以修改它。与名称的颜色一样，`name.rarity` 也会考虑附魔，但不考虑未激活的附魔。

除非文本另有设置，自定义名称和说明都显示为斜体。`upright(ctx, text)` 将 `Text` 转换为不带斜体的标签，可用于 `item.set("custom_name", tag)` 或 `item.lore_line`。`shown_lore(ctx, item)` 返回带有物品提示颜色和斜体的说明。

### 堆肥、刷怪蛋和皮革 {#composting-spawn-eggs-and-leather}

`calcite.item_info` 返回游戏对物品的了解。下面的示例说明一个物品堆是否适合堆肥。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_info.{compost_chance}
import calcite.items.{edit_item}

pub fn compost_note(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let chance = try compost_chance(ctx, try edit_item(ctx, stack)) else return String("Doesn't compost")
    return "Adds a layer {i32.saturate(chance * 100.0 + 0.5)}% of the time"
}
```

`compost_chance(ctx, item, level)` 是单个物品为已有 `level` 层的堆肥桶增加一层的概率，范围为 0 到 1。`none` 表示堆肥桶不接受该物品，0 表示接受但永远不会增加层数。省略 `level` 时，查询的是已有一层的堆肥桶：在原版中，空堆肥桶总能得到第一层。达到 7 层后，概率为 0。

概率取决于物品堆的 `compostable` 组件和已加载的数据包，执行 `/reload` 后也是如此。如果数据包让概率取决于堆肥桶以外的因素，例如记分板分数，调用会以 `unsupported` 失败。需要 API 1.176。要传入自己的方块状态，请调用 [`item_compost_chance`](api/inventory.md#item_compost_chance)。

`spawn_egg(ctx, "minecraft:pig")` 返回生物的刷怪蛋 ID，没有时返回 `none`。插件的刷怪蛋按 ID 查找，例如 `brutes:brute` 对应 `brutes:brute_spawn_egg`，并且默认必须生成该生物。`spawned_type(ctx, item)` 读取物品堆会生成什么。

`shown_color(ctx, item)` 以 RGB 返回已染色物品的颜色。未染色的原版皮革盔甲返回 `LEATHER_COLOR`，其他未染色的物品返回 `none`。

### 按查看者显示说明 {#lore-per-viewer}

`player_item_lore(player, rows)` 让某个玩家看到不同的物品说明，而不更改物品本身。使用 SDK 时，用 `put(ctx, key, lines)` 填充一个 `ViewerLore`，再在玩家所在区域调用 `send` 发送。每次发送都会替换插件之前向该玩家显示的全部说明，发送空的则全部清除。它一直有效，直到玩家断开连接或插件重载。

`key` 是插件的某个自定义物品的路径，例如 `charm`。要为其他任意堆叠添加说明，请用 `viewer_key` 在堆叠上设置一个键。其他客户端能看到这个键，因此只能用于显示。没有任何行的键会隐藏该物品的说明。创造模式下的玩家看到的是保存的说明。

键位于其他命名空间时返回 `denied`。超过 32 个键、每个键 16 行、每行 256 字节或总计 8192 字节时返回 `bad_argument`。

### 以文本表示物品 {#items-as-text}

`calcite.item_text` 按命令的写法把物品写成文本，便于存入配置文件，或让管理员查看物品上的数据。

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

文本包含完整 ID 和物品堆自身的修改，不含数量和物品的默认值。与 `hover` 不同，它包含插件的组件，也包括私有组件，因此不要向不该看到它们的玩家展示。

`parse_item` 读取与 `/give` 相同的写法，例如 `iron_sword[damage=5,!tool]`，并检查最终的物品堆。物品未知时返回 `not_found`，其他无法读取的内容返回 `bad_argument`。如果无法从文本还原出相同的物品堆，`format_item` 会返回 `unsupported`。存在未激活的附魔、数据中有 NaN，或修改超过 64 KiB 时就是如此。

### 食物、饮品和装备 {#food-drinks-and-equipment}

`calcite.consumables` 设置物品用掉时会发生什么。`tonic` 制作一种半秒就能喝完的饮品。它先解除中毒，再以一半的概率给予速度效果，并开始十秒的冷却。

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

没有 `Consumable` 的物品既不能吃也不能喝。`Food` 决定它能恢复多少饥饿值。没有 `can_always_eat` 时，不饿的玩家只能在创造模式下使用它。`effects` 在使用结束时按顺序执行。`Apply` 只判定一次，要么给予全部效果，要么一个也不给。其余几种是 `Remove`、`ClearAll`、`Teleport` 和 `PlaySound`。没有 `sound` 时，使用物品不会发出声音。

`calcite.equipment` 中的 `Equippable` 是完整的 `equippable` 组件，包括槽位、音效、`asset_id`、谁可以穿戴该物品，以及发射器和剪刀能否对它起作用。

`read` 和 `set` 的用法与 `AttackRange` 相同。`item.food`、`item.cooldown` 和 `item.equip` 可以更简短地设置常用字段。要用作自定义物品的默认值，请将 `as_tag()` 放入 `components`。带有 `hidden_effect` 的效果无法保留，因此 `Consumable.read` 会返回 `unsupported`。请用 `item.component` 读取这样的物品堆。

### 物品技能 {#item-abilities}

`calcite.item_abilities` 把一次使用物品的点击转换为一次操作。用 `@on` 订阅触发技能的事件：`"player_use_item"`（右键点击）、`"player_interact_block"`、`"player_interact_entity"` 或 `"player_swing"`。`ability_input(ctx, e)` 读取事件，手中没有物品或点击已被其他处理函数占用时返回 `none`。`claim(ctx, rule)` 检查物品、所用的手和潜行状态，再次查看槽位，并将点击标记为已处理，因此要在执行任何操作之前调用它。

在 `player_interact_block` 中，用 `calcite.item_abilities` 的 `BlockClick.read(e)` 读取点击信息。调用 `set_block(ctx, false)` 可跳过方块操作，让物品尝试生效，例如靠着木桶放置方块。调用 `set_item(ctx, false)` 可保留主手的常规操作，例如打开木桶，同时阻止方块取走物品或将物品放置下来。

禁用物品时，只有在原物品堆通常会返回 `TRY_WITH_EMPTY_HAND` 的情况下，方块才会执行主手的默认动作。手持另一朵花点击已有花的花盆时，花盆保持原样。副手拿着荧石时，用木棍点击已充能的重生锚不会引爆它。如果本来可以在蛋糕上放蜡烛，则既不会放蜡烛，也不会吃蛋糕。

禁用方块并不阻止实时实例收到点击并打开自己的菜单。在旧版服务器上，`BlockClick.read` 会把每个缺失的选项视为 `true`。

每只手的两个选项初始值均为 `true`，后续处理器可以分别修改。潜行、权限和冷却检查仍然有效。取消事件会阻止两项操作。单独的 `player_use_item` 请求会独立判定。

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

- `cooldown_ticks`（0 到 72000）在物品上显示原版的冷却，仅适用于 `"player_use_item"`。接管挥手动作会保留动画。使用 `Event.cancel` 可以向其他玩家隐藏此动画。攻击单独处理。
- 要在冷却开始时消耗一次充能，请在 `player_use_item` 中在传给 `claim` 的 `Ability` 规则中设置 `after_use: some(try item.build(ctx))`。这只是提交修改，事件结束前不要再改动该槽位。传入 `after_use: some([])` 可清空手中的物品。省略该参数即可保留物品。
- 点击方块时也可能发送一次使用。为每个玩家保留一个 `AbilityGate`，可让一个技能每刻最多运行一次。
- 按物品的 ID 或私有组件匹配，不要按名称或说明匹配，因为玩家可以仿制这些内容。

其他模块可用于其余部分：

| 模块 | 用途 |
| --- | --- |
| `calcite.item_cooldowns` | 由插件自己保存的冷却和充能次数，可通过 `group` 在多个物品或触发器之间共用。`Cooldowns.claim(tick, rule)` 消耗一次充能，并说明当时是否有可用的充能；`read` 返回剩余次数。每个玩家一张表，每张表 64 个组。它不会保存，也不会在客户端显示。 |
| `calcite.item_triggers` | `first_trigger(ctx, e, rules)` 返回第一条与事件匹配的规则的索引，可按物品、手、方块、世界、权限等匹配。它不会执行任何操作。 |
| `calcite.item_instances` | 独一无二的物品。每个物品都有一个序列号和一个修订号，存放在私有组件和一条保存的记录中，旧修订号的副本会被拒绝。只能从全局实例调用。模块开头的注释说明了如何安全地发放物品。 |
| `calcite.item_models` | 供构建工具使用：生成资源包（`ModelPack`）的物品定义、模型、纹理和装备文件，在打包之前放入插件的文件夹。 |

### 打包前检查图片文件 {#check-image-files-before-packing}

`TextureAsset.new` 把 ID 与 PNG 文件关联起来。`identifier()` 返回 ID，`texture_path()` 返回资源键，`file()` 返回相对于插件根目录的路径。`TextureAsset.from_file` 可以按常规路径推断 ID。显式传入第二个键只描述客户端原本查找图片的位置，无法让客户端改用其他路径。

显式路径必须指向 `textures/` 下的 PNG 文件，例如 `smith:textures/entity/ash.png`。动物皮肤和穿戴的装备应将动画参数设为 `none`。动画元数据适用于图集中的精灵，例如方块和物品纹理。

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

`SkinVariant.textures()` 先列出成年动物的图片，每张图片只列一次。`EquipmentLayers.textures()` 按绘制顺序列出图片。不同身体部位可能用同一个 ID 引用不同文件。`missing_textures` 默认只列出当前命名空间中缺少的文件，并去除重复项。将 `include_external` 设为 `true` 可一并列出其他命名空间的文件。检查仅涵盖本次构建已添加的文件。

### 装备套装和属性 {#equipment-sets-and-stats}

`calcite.equipment` 在 `"player_equipment_changed"` 处理函数中读取玩家穿戴的装备。`set_count(e, pieces)` 统计玩家穿戴了套装中的几件，`Bonuses` 收集最多八个效果，并通过 [`player_equipment_effects`](players.md#gear-bonuses) 发送。`calcite.item_stats` 对玩家穿戴的装备累加插件自己定义的某个数值，例如暴击率。这个数值有什么作用由插件决定。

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

### 烟火之星与烟花火箭 {#firework-stars-and-rockets}

`copy_star` 将烟火之星的效果追加到烟花火箭的效果列表末尾。两个槽位的内容都保持不变。如果任一组件缺失或已被屏蔽，函数会返回 `none`。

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

使用 `FireworkExplosion` 创建烟火之星，并用 `FireworkShape` 指定形状。`colors` 和 `fade_colors` 会保留有符号整数值、重复项及原有顺序。`has_trail` 与 `has_twinkle` 可以单独设置。一枚火箭最多可有 256 个效果。`flight_duration` 的取值范围为 0 到 255。普通火箭继承的值为 1，空的 `Fireworks` 组件则使用 0。

## 保存容器槽位 {#saving-container-slots}

将单个方块实体的 `Items` 列表传给 `ItemSlots.read_items`。编解码器会将数值型槽位编号转换为整数。缺少 `Slot` 时按 0 处理。只取低 8 位，因此 `-1b` 表示第 255 号槽位。对于 `minecraft:container`，`ItemSlots.read_container` 要求提供数值型 `slot` 和嵌套的 `item`。每次都要指定容量（0–256），这样才能保留末尾的空槽位。两种读取方式都会拒绝格式错误的条目、重复的槽位和越界的索引。整个列表必须符合物品 NBT 的 2 MiB 限制。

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

可以从 `ItemSlots.empty(size)` 或已保存的列表开始。`get(slot)` 返回副本或 `none`。两种读取方式都会保留 1 到 99 之间的已存数量，即使该物品类型当前的堆叠上限更低。写入前，请调用 `build(ctx)` 验证物品堆。`set(ctx, slot, stack)` 先检查要放入的物品，传入 `none` 即可清空槽位。`items(ctx)` 和 `container(ctx)` 会验证每个物品堆，仅按编号升序输出非空槽位，都不会写入物品栏。

用 `edit.with_type(ctx, "iron_pickaxe")` 创建经过校验的副本，保留数量、显式设置的值和移除标记。其余组件继承新类型的默认值。即使数量超出新类型的堆叠上限，原件也不会改变。

### 在自己的数据中保存物品 {#items-in-your-own-data}

`calcite.item_records` 可将物品堆转换为字节，用于已保存的记录或文件，也可转换回来。`save_items(ctx, items)` 最多接受 256 个槽位，空槽位用 `none` 表示。`load_items(ctx, bytes)` 返回相同的列表，顺序、长度和空槽位都不变。`save_item` 和 `load_item` 用于单个物品堆。它们会保留所有组件（包括私有组件）、容器内的物品以及 1 到 99 的数量。超出物品上限的数量也会保留，但 `build(ctx)` 会拒绝，因此放入槽位前请先拆分。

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

每次调用要么处理全部物品堆，要么失败，因此绝不会得到不完整的列表。如果某个物品堆无效，或记录会超过 2 MiB 或 64 层嵌套容器，保存会以 `bad_argument` 失败。`data_write` 接受的记录最大为 1 MiB。加载时，如果字节不是单个 NBT 标签，会返回 `bad_layout`；如果物品未注册（例如来自缺失的插件），会返回 `not_found`；记录的其他问题均返回 `bad_argument`。加载失败时请保留记录。世界尚未加载注册表时（如在 `on_load` 中），保存和加载都会以 `wrong_phase` 失败。

记录会注明保存它的游戏版本，在其他版本上加载会以 `unsupported` 失败。更新后，可以传入 `any_version: true` 照样尝试。内容不会经过任何转换，因此格式已改变的物品堆可能会加载失败，或与原来不同。如果记录含有更高版本 SDK 新增的字段，加载总会以 `unsupported` 失败。替换记录前请先检查结果。

## 不使用 SDK 构建堆叠 {#building-stacks-without-the-sdk}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `item_make(item, count, components)` | 用 `item`（物品的注册表条目）构建一个数量为 `count` 的堆叠，并带上 `components`：一个数据组件补丁复合标签，格式与堆叠的 `components` 相同，ID 前加 `!` 表示移除该组件；不带组件时传入空字节。以 NBT 形式返回该堆叠，格式与 `inventory_set` 接受的相同。堆叠按原版检查由命令物品参数构建的堆叠的方式检查：每个组件按其编解码器检查，数量须在 1 到物品的最大堆叠数量之间。 | 条目不是物品时返回 `bad_handle`。空气、数量不在 1 到最大堆叠数量之间、组件类型不存在、值不被其编解码器接受、插件组件只发送而不保存、`custom_data` 设置了 `"calcite:item"`、堆叠的 NBT 超过 2 MiB，或 `components` 不是复合标签时返回 `bad_argument`。`components` 不是 NBT 时返回 `bad_layout`。世界尚未加载注册表时（如在 `on_load` 中）返回 `wrong_phase`。 |
| `item_component(stack, component)` | 根据组件类型的注册表条目，以 NBT 形式返回堆叠的某个数据组件：堆叠自身的值，否则为物品的默认值。两者都没有时，或堆叠为空时，返回空字节。 | 条目不是组件类型时返回 `bad_handle`。堆叠无法读取为堆叠时返回 `bad_argument`。`stack` 不是 NBT 时返回 `bad_layout`。世界尚未加载注册表时返回 `wrong_phase`。 |
| `item_potion(stack)` | 读取物品堆叠的药水内容、生效前的基础效果和显示颜色。不会施加效果。 NBT 复合标签，包含已保存的 `contents`、列表 `base_effects` 和 32 位整数 `color`。组件缺失或物品堆叠为空时返回空字节串。 | `bad_argument`, `bad_layout`, `wrong_phase` |
| `item_crafting_remainder(item)` | 返回一份原料通常会在合成栏中留下的物品。留下的数量是一个，带有默认组件。 | 没有剩余物品或该物品不可用时返回 `not_found`。条目无效、物品已停用或条目属于其他注册表时返回 `bad_handle`。加载期间或物品注册表尚未就绪时返回 `wrong_phase`。 |

水桶会留下空桶。注册自定义物品前，可将 `ItemType.crafting_remainder` 设为 `some(String("minecraft:bowl"))` 等值。复制书等配方可自行决定留下什么。`minecraft:use_remainder` 组件用于确定使用物品后留下的物品。
| `item_parse(text)` | 读取按命令写法书写的物品，如 `minecraft:stick[max_stack_size=5]`，返回 NBT 复合标签：`item` 是数量为一的堆叠，`read` 是该物品在文本中占用的 UTF-16 单元数。物品之后的内容不会读取。文本不是物品时只有 `error`，用英文说明错误所在。 | 文本过长时返回 `bad_argument`。世界尚未加载注册表时返回 `wrong_phase`。 |

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

编辑药水或药箭时应把基础效果分开。把它们加入自定义效果列表会导致重复施加。`effects()` 按顺序列出两组效果，持续时间均未缩放。

```calx
import calcite.potions.{potion_of}

if let info = try potion_of(ctx, stack) {
    var contents = info.contents.copy()
    contents.custom_color = some(0x3366cc)
    try contents.apply(mut edit)
}
```

## 当前菜单 {#the-current-menu}

在可访问物品栏的区域或服务器调用中，`current_menu` 读取已生效的上部槽位 `slots` 和光标上的物品 `carried`。空槽保留原位置。没有打开容器时，`inventory` 的槽位 0 是合成结果，1 到 4 是材料。用 `item` 编辑独立副本。排队的修改提交后才可见。SDK 每次读取快照时只调用一次 `player_menu_view`。

`menu` 表示菜单 ID。坐骑的物品栏使用 `mount`，玩家自己的合成栏使用 `inventory`。合成器的 `slots` 只包含九个输入槽，不包含输出槽。

```calx
import calcite.menu_view.{MenuDetails, current_menu}

let screen = try current_menu(ctx, player)
if let MenuDetails.Choices(rows) = screen.details {
    if let id = rows.choice() { try ctx.log(LOG_LEVEL_INFO, id) }
}
```

`Choices` 按按钮顺序列出切石配方或织布机图案。没有对应选项时，`choice` 返回 `none`。村民交易中，`hint` 是请求的行，`active` 是付款能买到的交易，没有则为 -1。`Furnace` 给出剩余燃烧时间和已用烹饪时间，`Brewing` 给出剩余时间和燃料。计算比例前请先检查总量。

`MenuDetails.Plain` 不提供额外数据，包括附魔台和铁砧的费用、讲台页码、信标设置及合成器中已禁用的槽位。后续版本可能会增加更多类型。`Brewing` 提供 `ticks_left`、`total_ticks`、`fuel` 和 `total_fuel`。只要响应不超过 1 MiB，商人就可以有至多 4096 项交易。交易提供程序对价格、使用次数和经验值的更严格限制不适用于这里。

客户端会重复使用 `window`，`state` 也会回绕。仅在同一次服务器运行期间使用 `same_opening`。若菜单已被替换，`refresh` 会返回 `conflict`。只有所属插件实例能从 `Tracked` 获取视图 ID 和编辑版本。无法读取未跟踪的界面或实时实例界面。

遇到 `wrong_phase` 时，请在之后的区域调用中重试。生物回合中、服务器处理点击或配方期间、菜单所需实体不可用时都可能返回此状态。服务、提供程序和 `mob_ai` 调用不能读取已跟踪的界面，即使界面属于调用方。如果给已打开的容器添加了 `LootTable`，读取会返回 `conflict`。

## 虚拟容器 {#virtual-containers}

插件可以打开一个背后没有方块的容器界面，用作按钮菜单。其中的物品仅供显示：点击不会移动菜单或玩家物品栏中的任何物品，关闭时会还原光标，除非插件允许玩家在其中移动物品。这些调用需要 `virtual`，且玩家须在发起调用的区域内。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `inventory_open_virtual(player, menu, title)` | 调用成功后打开界面，并返回其物品栏，供在同一调用中用 `inventory_set` 填充。`menu` 是 `minecraft:generic_9x1` 至 `minecraft:generic_9x6`（9 到 54 个槽位）、`minecraft:anvil`（3 个）或 `minecraft:hopper`（5 个）。`title` 是文本组件。 | 其他菜单返回 `unsupported`。不是菜单的条目返回 `bad_handle`。在 `"container_open"`、`"container_closing"` 或 `"container_close"` 处理函数中返回 `denied`。标题有问题时返回 `bad_layout` 或 `bad_argument`。 |
| `inventory_track_virtual(inventory, key)` | 在同一调用中，请求接收该界面的 `"virtual_menu"` 事件，并返回其视图编号。`key` 是插件自选的数字，用来区分自己的菜单。 | 键为负数时返回 `bad_argument`。已在跟踪时返回 `conflict`。界面属于其他插件时返回 `denied`。 |
| `inventory_set_virtual_interactive(inventory, put, take)` | 在同一调用中，开始跟踪界面之后，允许玩家向某些槽位放入物品，并从某些槽位取出物品。`put` 和 `take` 中每个槽位占一位，最低位对应槽位 0。 | 尚未跟踪时返回 `conflict`。铁砧返回 `unsupported`。有超出最后一个槽位的位时返回 `bad_argument`。界面属于其他插件或已经打开时返回 `denied`。 |
| `inventory_edit_virtual(player, view)` | 返回已打开界面的槽位副本，供用 `inventory_set` 更改。调用成功后，所有槽位一次性更改。 | 该界面已不再打开时返回 `stale_handle`。界面属于其他插件时返回 `denied`。有编辑或关闭正在等待时返回 `conflict`。 |
| `inventory_set_virtual_title(inventory, title)` | 通过这样的编辑更改标题，无需关闭界面。 | 铁砧或漏斗返回 `unsupported`。物品栏不是编辑副本时返回 `denied`。 |
| `inventory_close_virtual(player, view)` | 如果打开的仍是该界面，则将其关闭。 | 与 `inventory_edit_virtual` 相同。 |

如果对某次编辑的任何一次写入失败，整次编辑都会被放弃。对于声明了 API 1.174 或更高版本的插件，此后对它调用 `inventory_size` 和 `inventory_get` 会返回 `conflict`。对于分页菜单，请在同一次编辑中更改槽位和标题。

`"virtual_menu"` 会通知界面何时打开、玩家何时点击以及界面何时关闭。`/menu` 打开一行槽位，中间是一颗绿宝石，点击它会关闭菜单：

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

它申请 `commands`、`events`、`persistence`、`virtual` 和 `world_write`。[事件](events.md#blocks-items-and-inventories)进一步说明了各个阶段，以及 `"inventory_click"` 如何先一步阻止点击。如果客户端在看到第一次点击的结果之前又发送了第二次点击，第二次点击不会传给插件：服务器会改为重新发送界面。对于只能取出物品的预留菜单，同一刻收到的连续 Shift 点击仍可作用于各个尚未改动的不同槽位。设置 `reserved_loot_deposits = true` 后，这一例外也适用于从允许存取物品的预留菜单中取出物品的操作。存入物品时一律不适用。每次点击都需要单独批准。

要让玩家在这样的界面中存放物品，请在 `inventory_track_virtual` 之后调用 `inventory_set_virtual_interactive`。对于箱子的前两行，`put` 和 `take` 都是 `(1u64 << 18) - 1`，其余槽位仍是按钮。物品在其中的移动方式与箱子相同，每次点击后都会触发 `"virtual_menu"`，并带有点击后的槽位。这些槽位中的物品属于插件，因此请在每次点击时保存。关闭界面只会把光标上的物品还给玩家，`closed` 会再次给出这些槽位。

## 消耗物品并发放奖励 {#spending-items-and-giving-rewards}

有了 `world_write`，发送者的区域命令就能一次完成物品栏槽位变更和奖励发放。只发奖励时，直接调用 `reward`，无需调用 `replace`。在 `player_use_item` 中，只有首个将 `handled` 设为 true 的处理器才能暂存事务。事务必须改变所用槽位的内容。只设置 `handled` 时，玩家会保留物品。

此示例需要 `events` 和 `world_write`。潜行时使用紫水晶碎片，可以用一块碎片换一个苹果。物品栏空间不足是正常的拒绝原因。如果处理器返回 `denied`，服务器会将其计为一次插件故障。此时应取消使用并告知玩家。取消后也不会开始冷却。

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

`replace` 会比较整个物品堆，包括数量和私有组件。空字节序列表示空槽。每个槽位只能指定一次。每次请求的 262144 字节上限同时计入 `before` 和 `after`，因此一堆数据量大的物品就可能超限。替换完成后，奖励会进入槽位 0 到 35，创造模式也一样。

调用成功只表示计划已暂存。此后如果命令失败、使用被取消或有任何其他操作写入该玩家的物品栏，计划仍可能被丢弃，且不会另行通知。仅仅传送不会丢弃计划。成功使用后，冷却作用于原物品。

从 `player_item_sequence(player)` 加一开始。每个插件对每名玩家只保留一个待确认的请求。在后续调用中检查编号，重试同一请求时使用相同编号。服务器会将回执和物品栏一起保存。保存前崩溃或恢复备份都可能使两者一起回退。原版会在保存时丢弃回执。插件数据、命令和外部支付彼此独立。

### 玩家装备 {#player-equipment}

`PlayerEquipment.read` 读取当前选中的快捷栏槽位、副手和四个盔甲槽。可以修改单个槽位，也可以把 `ArmorContents` 传给 `replace_armor`。未指定的部位会被清空。`clear_armor` 保留双手的物品。`clear_hands_and_armor` 会丢弃全部六个物品堆。背包的其他槽位保持不变。替换前请检查物品是否适合该槽位。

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

在同一次回调内用 `world_write` 权限和正序号调用 `stage`。请在玩家本人的命令中使用此示例。若改为处理物品使用操作，请先将 `handled` 设为 true，并在调用 `stage` 前，在同一事务中修改正在使用的手中的物品。示例一次填入两个空槽。没有改动时返回 `false`。受理后，在后续调用中检查 `player_item_sequence` 以确认事务是否已提交。

### 规划部分转移 {#planning-a-partial-transfer}

把同一名玩家的 `inventory_get` 原始快照传给 `StoragePlan.of`。按使用顺序选取 0 到 35 中互不重复的槽位，跳过预留槽位。这个例子只用三个槽位来装 80 个苹果。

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

`insert` 先补满匹配的物品堆，再使用空槽。上限取物品的 `max_stack_size` 和可选的槽位上限（1 到 99，默认 99）中的较小值。`remove` 按槽位顺序取出匹配的物品。两者都使用请求的数量，忽略样本的数量，返回已转移的数量。私有数据、嵌套物品的数量和未激活的附魔都必须匹配。用 `stack(slot)` 查看规划结果。

规划不会改变物品栏。如果没有变化，`transaction()` 返回 `none`。否则，构建请求并通过 `player_item_transaction` 为同一名玩家提交。只有发生变化的槽位会与快照核对。每份快照最多 262144 字节，完整请求仍须符合上面的限制。

### 检查交易 {#checking-a-trade}

用 `stock` 查看当前计划。假设匹配的三堆绿宝石分别有 5、2、5 个，`slots` 会按选择顺序列出三个槽位编号和对应数量。样本数量为 5 时，`exact` 列出第一堆和第三堆的槽位编号。`units` 是 12。

这笔交易需要 7 个绿宝石和 1 个苹果。`quote` 先按顺序试扣最多 36 项费用，再尝试放入最多 36 项奖励。数量由每对参数的第二项指定，零表示跳过该项。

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

`StorageQuote.Missing` 按费用顺序列出不足的数量，并跳过奖励。`StorageQuote.Overflow` 按奖励顺序列出放不下的数量。两者都保留零值。`StorageQuote.Fits` 包含之前计划的修改，如果没有净变化则返回 `none`。

试算不会修改计划，也不会预留物品或空间。调用 `build` 检查请求大小。为同一名玩家提交后，稍后用 `player_item_sequence` 确认结果。如果槽位内容已变或奖励绑定了其他玩家，交易仍可能失败。

### 编辑整个物品栏 {#editing-a-whole-inventory}

`calcite.storage_plan` 中的 `InventoryEdit` 规划对一个物品栏所有槽位的修改，`apply` 在同一次调用中写入。玩家的 41 个槽位用 `of_player`，本次调用可写入的其他句柄用 `read`，例如 `"container_open"` 中的句柄或虚拟容器的句柄。它需要 `world_write`，但不需要命令或使用物品。请声明 API 1.56 或更高版本：更旧的版本会对插件隐藏未激活的附魔，编辑可能导致它们丢失。要编辑受跟踪的菜单，请声明 API 1.174 或更高版本。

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

| 方法 | 作用 |
| --- | --- |
| `add(ctx, item, n)` | 先放入匹配的物品堆，再放入空槽。返回已放入的数量。 |
| `take(ctx, item, n)`, `take_anywhere(ctx, item, n)` | 按槽位顺序取出匹配的物品。返回已取出的数量。只有 `take_anywhere` 还会查看盔甲和副手。 |
| `clear_type(id)`, `clear_exact(ctx, item)` | 清空含有该物品的槽位（不论其数据），或只清空整堆完全相同（包括数量）的槽位。 |
| `clear()`, `clear_storage()` | 清空所有槽位，或所有存储槽位。 |
| `set(slot, stack)`, `set_contents(stacks)`, `set_storage_contents(stacks)` | 替换一个槽位、全部槽位或仅存储槽位。列表较短时清空其余槽位，过长时返回 `bad_argument`。 |
| `stack(slot)`, `contents()`, `storage_contents()`, `stock(ctx, item)` | 读取包含规划修改的物品栏。 |

存储槽位是指玩家的 0 到 35 号槽位，以及其他物品栏的所有槽位。`add`、`take`、`clear_type`、`clear_exact` 和 `stock` 只处理存储槽位。物品的匹配和堆叠方式与 `StoragePlan` 相同。超过物品堆叠上限的物品堆会保持原样，直到有物品从中取出。`of_player` 将最后 5 个槽位留给装备。只有用 `of_player` 创建的方案才能调用 `transaction()`。`read` 默认将所有槽位都视为存储槽位，打开漏斗时显示的 41 个槽位也不例外。用 `storage` 指定前多少个槽位是存储槽位，用 `maximum` 限制 `add` 生成的物品堆大小。

`apply` 要么写入所有已修改的槽位，要么一个也不写入。如果本次调用在读取后修改过其中的槽位，返回 `conflict`；只读物品栏返回 `denied`；不能放在那里的绑定物品返回 `bad_argument`。来自先前调用的编辑返回 `stale_handle`。如果服务器已接受对玩家物品栏的一次写入，之后又拒绝另一次写入，`apply` 会改为触发 panic。这会停止处理函数，丢弃它所做的全部修改，并计为插件的一次[故障](capabilities-and-budgets.md#faults)，因此绑定物品只应规划给它的所有者。如需回执，请改为把 `transaction()` 传给 `player_item_transaction`。

向受跟踪的菜单写入数据失败时，服务器会丢弃本次编辑。此后，如果插件声明了 API 1.174 或更高版本，对该句柄调用 `inventory_size` 和 `inventory_get` 都会返回 `conflict`。更旧的插件仍会读到已丢弃的物品堆。请在后续调用中重新开始编辑。

不要在 `"container_open"` 中在玩家和容器之间转移物品。如果容器没有打开，它的修改会被丢弃，而玩家的修改不会。界面先行关闭的虚拟容器也是如此。如果容器并未正在打开，请使用 [`Edit.set_slot`](worlds-and-blocks.md#put-items-back-into-a-container)。它会逐个检查并设置槽位，因此修改可能只有一部分生效。

## 通过命令丢出物品 {#dropping-items-from-a-command}

有了 `world_write`，普通命令只能为执行该命令的玩家提交一次丢出请求。`drop_selected` 通过 `player_drop_slot` 丢出快捷栏当前选中槽位（0 到 8）中的物品。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_drops.{WHOLE_STACK, drop_selected}

pub fn drop_hand(ctx: RegionCtx, player: Player, request: i64) ! AbiError {
    try drop_selected(ctx, player, request, WHOLE_STACK)
}
```

其他槽位可用 `drop_slot` 或 `drop_equipment`。9 到 35 是物品栏的其余槽位，36 到 39 依次对应脚、腿、胸和头，40 是副手。`drop_stack` 通过 `player_drop_stack` 丢出插件提供的物品堆，不扣除物品栏中的物品。绑定的物品和装有绑定物品的箱子都不能丢出。

调用成功只表示请求已排队。命令执行失败、返回失败响应或未识别出命令时，请求会被丢弃。`item_drop` 和 `entity_spawn` 都必须允许丢出。任一事件否决或来源槽位发生变化时，本次操作不会扣除物品。调用之后，如果执行者移动了位置，更换了世界、游戏模式或选中的槽位，或者打开或关闭了菜单，即使是同一命令造成的，也不会扣除。丢出被拒绝时，执行者只会看到命令失败，看不到命令的任何回复，但命令的其他更改仍然有效。修改准备丢出的数量只会改变实际出现在世界中的数量。

在区域内订阅 `player_drop_result`，需要 `events` 和 `world_write`。用 `DropResult.read(e)` 查看 `.reason`、`.slot`、`.removed`、`.emitted` 和 `.entity`。原因为 `Dropped`、`Denied` 或 `Changed`；如果 `item_drop` 的处理程序将 `spawns` 设为 false，则为 `Other("vanished")`：物品堆已从物品栏中消失，且没有物品出现。为 `request` 选择正数以匹配结果。插件重新加载或玩家会话结束后，可能收不到结果。事件预算耗尽时，服务器也可能跳过结果通知。使用同一编号重试可能导致重复丢出物品。

## 在任何容器上打开菜单 {#menus-over-anything}

[服务器作用域](calling-the-host.md)中的调用可以在任何有槽位的对象上打开菜单：玩家的物品栏或末影箱、世界中的箱子，或插件自己创建的槽位。它是普通菜单，点击会移动物品，打开同一个菜单的玩家共享其内容，`"container_open"` 处理函数可以阻止它。`/bin` 打开一个所有人都能放东西的箱子：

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

它请求 `commands`、`world_write` 和 `whole_world`。 最后一名玩家关闭后，里面的物品就会消失。`"container_close"` 带有这些槽位，供需要保存它们的插件使用。

| 调用 | 作用 |
| --- | --- |
| `menu_open`、`menu_close` | 在调用返回时打开菜单，以及关闭玩家打开着的菜单。铁砧、工作台等自行工作的菜单不需要对应任何对象，商人的菜单则使用 `offers`。 |
| `menu_leave` | 关闭菜单但不通知客户端，客户端会一直显示到下一个菜单打开。鼠标指针保持原位。 |
| `menu_info` | 玩家打开着的菜单。 |
| `menu_set_title`、`menu_refresh` | 更改标题，以及将菜单内容重新发送给玩家。 |
| `menu_property`、`menu_set_property` | 菜单显示的数值，例如铁砧的花费。 |
| `menu_set_offers` | 插件打开的商人菜单所出售的内容。 |
| `inventory_find`、`inventory_read` | 任何拥有物品栏的对象的物品栏，以及一次读取其全部槽位。同一次调用中放置的容器也可以放入物品。 |
| `container_revision` | 插件的容器自上次查看后是否有变化。 |
| `player_select_slot` | 让玩家手持快捷栏的另一个槽位。 |
| `player_cooldown`、`player_set_cooldown` | 玩家还要多久才能再次使用某物品。 |
| `item_upgrade` | 将旧版本游戏保存的物品转换为当前版本的格式。 |
| `item_to_packet`、`item_from_packet` | 物品在发给客户端的数据包中的形式，供自己读写数据包的插件使用。 |
| `tag_entries` | 标签中的内容，例如所有原木。 |

以下事件在菜单或物品发生变化之前触发，处理函数可以阻止或更改它：

| 事件 | 时机 |
| --- | --- |
| `"menu_drag"`、`"creative_slot"`、`"trade_select"` | 玩家拖过多个槽位、在创造模式下将物品放入槽位，或选择商人的交易。 |
| `"menu_result"` | 合成格、铁砧、砂轮或锻造台做出了物品。 |
| `"container_closing"` | 菜单即将关闭，里面的物品都还在。处理函数取走的物品归插件所有。 |
| `"inventory_close"`、`"swap_hands"` | 玩家关闭自己的物品栏，或交换双手的物品。 |
| `"item_damage"`、`"item_break"`、`"item_mend"` | 物品磨损、损坏，或被经验修复。 |
| `"item_move"`、`"hopper_pickup"` | 漏斗、投掷器或合成器移动物品，或漏斗从地上拾取物品。 |
| `"furnace_burn"`、`"furnace_start"`、`"furnace_smelt"`、`"furnace_extract"` | 熔炉点燃燃料、开始烧制物品、烧制完成，或玩家取出成品。 |
| `"brew_fuel"` | 酿造台消耗烈焰粉。 |
| `"enchant_offers"`、`"enchant_item"` | 附魔台显示选项，或玩家选择其中一项。 |

## 服务器运行时的配方 {#recipes-while-the-server-runs}

[注册表](registries.md)在插件加载时添加配方。服务器作用域中的调用之后也可以更改配方，每名玩家的配方书会随之更新。更改会持续到服务器停止或数据包重新加载。

| 调用 | 作用 |
| --- | --- |
| `recipe_add`、`recipe_remove` | 添加一个以数据包格式编写的配方，或移除任意配方。 |
| `recipe_reset` | 恢复为数据包自带的配方。 |
| `brew_mix_add`、`brew_mix_remove`、`brew_mix_reset` | 为酿造台添加一种混合方式、移除一种，或全部移除。混合方式可以通过 `brew_mix` 事件就每个物品堆叠询问插件。 |
| `recipe_names`、`recipe_read` | 所有配方的 ID，以及其中一个配方。 |
| `recipe_match` | 一组物品能合成什么。 |
| `recipe_book_read`、`recipe_book_change` | 玩家已知的配方。 |

## 发放完整礼包 {#giving-a-whole-kit}

`player_grant_items(player, sequence, items)` 给予玩家多个堆叠，如果无法全部放下，则一个也不给。它只能在玩家于自己所在区域运行的命令中使用（在其他地方返回 `denied`），并需要 `world_write`。

- `items` 是包含 1 到 36 个堆叠的 NBT 列表，最多 262,144 字节。它们会放入快捷栏及其上方的 27 个槽位，不会有任何物品掉在地上。放不下时返回 `denied`，创造模式下也一样。
- `sequence` 比 `player_grant_sequence(player)` 返回的数字大一，后者从 0 开始。其他数字返回 `conflict`，因此重试的命令不会重复发放礼包。如果同一调用已经更改过物品栏，发放也会这样失败。
- 物品在命令成功之后才会到达，且仅当玩家的物品栏、位置和所选槽位都没有变化时才会到达。因此，请在之后的命令中确认该数字已经增加，再记录礼包已领取。
- 这些数字由插件为每个玩家单独计数，玩家重新连接或服务器重启后重新开始。

参考文档（英文）：[inventory](../../../../../docs/plugins/api/inventory.md)。
