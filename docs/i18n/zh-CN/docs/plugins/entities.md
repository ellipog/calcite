---
title: 实体
description: 读取实体的位置、运动和状态，以及生成、移动、伤害和更改实体。
---

# 实体

插件用 `Entity` 句柄指代实体，并以 `EntitySnapshot` 的形式读取实体。实体调用在区域中运行，作用于该区域中的实体。[live 实例](live-instance.md#entities)有自己的调用，可用于服务器上的任何实体。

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

普通区域事件、跟随玩家的任务和区域命令可以查询本区域中的实体，并用 `world_write` 将修改加入队列。读取不会看到尚未应用的修改。修改在步骤结束时按顺序应用；调用失败则丢弃该次调用的修改。[生物 AI](providers.md#mob-ai)和[战斗](providers.md#combat)仍遵循各自的规则。

## 快照 {#snapshots}

`entity_snapshot(entity)` 返回一个 `EntitySnapshot`：

| 字段 | 内容 |
| --- | --- |
| `entity` | 实体的句柄。 |
| `kind` | 实体类型的注册表条目，用于 `id_name`。 |
| `uuid_most`、`uuid_least` | UUID。 |
| `x`、`y`、`z` | 位置。 |
| `vx`、`vy`、`vz` | 运动，单位为格每游戏刻。 |
| `yaw`、`pitch` | 朝向。 |
| `health` | 生命值，非生物实体为 0。 |
| `flags` | 1 在地面上，2 潜行，4 疾跑，8 着火，16 隐身，32 发光，64 生物，128 玩家。 |

找不到实体时，它以 `stale_handle` 失败；实体位于其他区域时，以 `out_of_region` 失败。

## 区块访问与实体查询 {#chunk-access-and-entity-queries}

从 API 1.154 起，`ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` 检查两个角之间的所有区块，包含两端。上下界颠倒、超过 1024 个区块，或有区块的方块坐标超出 `i32` 范围时，返回 `bad_argument`。世界句柄已失效时返回 `stale_handle`。

在区域作用域中，只有该区域拥有全部区块时才返回真，临时借给本次回调的区块也算在内。对于有效区域，拥有 `whole_world` 的服务器作用域返回真，全局作用域和实时作用域返回假。结果不指明所有者，也不保证区块已加载、有写入权限或下次调用仍可访问。

`calcite.regions` 中的 `owns_chunk`、`owns_block` 和 `owns_location` 检查半径为 0 到 15 个区块的正方形区域，默认半径为 0。`owns_entity` 遇到 `out_of_region` 时返回假，其他错误照常传递。

`ctx.entities_in_box_filtered(world, box, filter)` 接受一个 `BlockBox` 和本插件在本次加载期间注册的 `Filter`。位置判定、快照和顺序均与 `entities_in_box` 相同，过滤器不会扩大访问范围。

SDK 中的 `entities` 和 `nearest` 都接受可选的过滤器。它们按精确位置判断实体是否在 `Aabb` 内，包含下界，不包含上界。`nearest` 接受一个 `Vec3` 点，距离相同时选取第一个匹配的实体。各轴的跨度必须为正，点的坐标必须是有限值。

`count_in_block` 在区域外返回 `none`，在可访问但没有匹配实体的方块内返回 `some(0)`。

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

## 攻击武器 {#attack-weapons}

在区域内或拥有 `whole_world` 时使用 `AttackWeapon.read(ctx, entity)`。读取玩家时传入 `ctx.player_entity(player)` 的结果。实时实例使用 `AttackWeapon.live(ctx, entity)`（`live_entity_weapon`）。读取的是当前堆栈，排队的更改提交后才会生效。

`source` 的类型为 `WeaponSource`。玩家优先使用刺击的那只手，其次是正在进行的旋转攻击，最后才是主手。即使手中有物品，旋转攻击也可能是空手攻击。生物和盔甲架使用主手。可选的 `item` 是独立的 `ItemEdit` 副本，编辑它不会改变实体。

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

普通箭和光灵箭分别保存发射武器和拾取物品。`saved_launcher()` 根据保存的 ID 识别弓或弩，其他 ID 则保留为 `SavedLauncher.Other(id)`。命令可以设置该堆栈，命中时武器可能耗尽耐久。仅凭 ID 无法判断箭的实际发射方式。三叉戟、雪球和冰球使用各自的物品堆栈。SDK 会将未知来源保留为 `WeaponSource.Other(name)`。烟花火箭没有武器槽。

## 使用中的物品 {#active-item-use}

`ActiveUse.read(ctx, entity)` 读取玩家、生物或盔甲架在上次更新时正在使用的物品。`ActiveUse.player(ctx, player)` 通过 `player_entity` 查找实体。两者都在 `RegionCtx` 或 `ServerCtx` 中调用 `entity_active_item`。回调必须能访问本地实体，无需额外授权。在 `LiveCtx` 中，`ActiveUse.live(ctx, entity)` 通过 `live` 权限调用 `live_entity_active_item`。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

读取不会改变状态，也不会反映尚未生效的槽位改动。未使用物品或没有可用物品堆时，空的无名 NBT 复合标签对应 `none`。否则，`hand` 为 Int（`HAND_MAIN` = 0，`HAND_OFF` = 1），`item` 为 Compound，读为独立的 `ItemEdit` 副本。可用 `item_id()` 和 `amount()` 读取物品 ID 和数量。

`duration`、`remaining` 和可选的 `block_delay` 都是以游戏刻为单位的有符号 Int。只有 `remaining` 可以为负数。`elapsed()` 用 `i64` 计算 `duration` 减去 `remaining` 的差。只有玩家可能有格挡延迟，计算时会考虑默认值、覆盖和移除。存在延迟且已达到该时长时，`blocking()` 返回 true。它无法预测是否命中或造成多少伤害。玩家的 `duration` 是开始使用时确定的时长。生物的则根据当前使用的物品堆计算。

句柄失效、实体没有生命、回调缺少相应绑定、实体位于其他区域或返回数据超过 1 MiB 时，读取失败。在 `entity_land` 和 `mob_item_damage` 中，无法读取事件本身的生物，会返回 `wrong_phase`。

## 实体控制输入 {#actor-controls}

在 `LiveCtx` 中，`calcite.actor_controls` 的 `ActorControls.read(ctx, entity)` 通过 `live` 权限调用 `live_actor_controls`。结果始终包含 `horizontal_collision` 和 `vertical_collision`。缺少地形或方块数据时，`climbing` 为 `none`。读取不会请求区块。

对于玩家，`source` 为 `ControlSource.Player`，`PlayerKeys` 表示客户端上次报告的按键状态。`forward()`（1）、`backward()`（2）、`left()`（4）、`right()`（8）、`jump()`（16）、`sneak()`（32）和 `sprint()`（64）分别对应 `input_flags` 的各位。`sideways_axis()` 向左为正，`forward_axis()` 向前为正，相反的按键相互抵消。读取不会推断玩家的偏航角或向上输入。

对于生物和盔甲架，`ControlSource.Mob` 中的 `MobControls` 提供 `body_yaw`、`sideways`、`upward`、`forward` 和 `jumping`。这些输入不表示位移，也不预测移动。句柄失效、实体在远端或不属于生物实体、返回数据超过 1024 字节时，读取失败。

## 掉落物 {#dropped-items}

在区域内或使用 `whole_world` 时，可以通过 `calcite.dropped_items` 操作 `minecraft:item`。两个可选 UUID 各有用途。`owner` 限定只有指定玩家可以拾取，`thrower` 记录丢出物品的人。`ready_for` 只检查所有者和拾取延迟。物品堆的绑定、保护规则、事件以及物品栏剩余空间也会影响拾取。漏斗会忽略所有者和拾取延迟，生物会忽略所有者。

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

`DropEdit.apply` 使用 `world_write` 将一次修改加入队列。省略的字段保留原值。`clear_owner` 和 `clear_thrower` 可清除 UUID。同一次调用中生成的物品还不能修改，请在生成时把这些字段写入 NBT。读取会获取实体的完整 NBT，修改会重新加载物品堆，因此请避免每刻执行这些操作。

`health` 可将掉落物的剩余生命值设为 1 至 32767，不会改变物品的耐久度。

`age` 的取值范围为 -32768 到 32767。达到 6000 刻时，掉落物会消失。`FROZEN_AGE` 可以暂停计龄。`pickup_delay` 的取值范围为 0 到 32767 刻。部分生物也会检查这段延迟。`NEVER_PICKUP` 会停止倒计时。这两个特殊值都会阻止物品堆合并。将相应的字段设为 0 可重新计算寿命或结束拾取延迟。实时实例可以通过 `live_set_age` 和 `live_set_pickup_delay` 立即修改计时。

要在指定的 `Vec3` 坐标生成物品，请用 `DropEdit.spawn`。要在 `BlockPos` 指定的方块内随机生成物品，请用 `DropEdit.scatter`。后者调用三次 `random_float`，从插件的随机数流中取值，在每条轴的中间一半范围内选点，再将 Y 坐标下移 0.125 格，即物品高度的一半。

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

可按需指定 `owner` 或 `thrower`。生成时不能使用 `clear_owner` 和 `clear_thrower`。默认拾取延迟为 10 刻。

两种调用都需要 `world_write`。预留 ID 前，`world_drop_item` 会确认提供的物品堆可以保存，且物品堆及其内容均未绑定。`entity_spawn` 的保护和取消规则仍然适用，因此返回的句柄是临时的。不会扣除玩家的物品，也没有回执，不会触发 `item_drop` 或 `player_drop_result`。

## 区域效果云 {#area-effect-clouds}

在区域内或拥有 `whole_world` 权限时，用 `CloudState.read` 读取已存在的 `minecraft:area_effect_cloud`。调用会读取实体的完整 NBT。此处的所有者 UUID 只读。保存的效果时长尚未乘以时长系数。`custom_color` 仅表示显式指定的颜色。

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

`duration` 表示等待结束后的游戏刻数。`-1` 表示不因时间到期而消失。修改它会保留云的年龄。半径必须是 0 到 32 之间的有限值。等待时间和再次施加效果的间隔不能为负数。只使用内置药水和效果。正在缩小且半径小于 `0.5` 的云会在下一个活跃的游戏刻消失。

`put_custom` 默认跳过已有的效果类型。`replace: true` 会替换第一个匹配项，`remove_custom` 会删除所有匹配项。`CloudEdit.apply` 将一次需要 `world_write` 权限的合并操作加入队列。省略的字段保持不变。`custom_effects` 会替换整个列表，因此应先汇总所有修改。传入空列表即可清空自定义效果。在后续回调中重新读取以确认结果。

`CloudEdit` 中的 `none` 会保留 `base` 或 `custom_color` 的当前值，无法用它清除这两个字段。如果两个插件读取同一份效果列表并各自添加一种效果，两次调用都可能成功，但第二份列表会覆盖第一份。

## 村民的流言 {#villager-gossip}

在区域内或使用 `whole_world` 读取村民或僵尸村民的数据。实时实例可调用 `VillagerGossip.live(ctx, entity)`。两种调用都会读取一次实体完整的 NBT 复合标签。需要查询多个 UUID 时，可以复用这份快照。

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` 接受已读取的存档复合标签。缺少 `Gossips` 字段时返回 `none`。列表为空时，`by_target` 也是空映射。记录格式有误会返回 `bad_layout`。SDK 不认识的流言类型会被跳过。读取的数据超过 1 MiB 时，读取函数返回 `budget_exceeded`。

每个 `Reputation` 保留原始点数。`weighted()` 对 `major_negative`、`minor_negative`、`minor_positive`、`major_positive` 和 `trading` 分别按 −5、−1、1、5 和 1 加权求和，返回 `i64` 类型的分数。交易价格还受交易内容和其他效果影响。

## 生物转化 {#mob-conversions}

`calcite.conversions` 仅供获得 `live` 权限的原生插件使用。目标必须是完全加载的区块内仍存活的本地原版生物。`live_conversion_state` 读取一种转化的状态，不推进计时，也不抽取随机数。`live_conversion_edit` 立即应用修改，只有状态发生变化时才返回 `true`。保护规则可阻止修改。目标正忙时返回 `conflict`。服务器用多个线程处理实体时，在 `LIVE_CALL_ENTITY_TICK` 期间所有目标都处于忙碌状态，此时请改用 `LIVE_CALL_TICK_END`。

下例将正在治疗的僵尸村民的剩余治疗时间限制在 100 刻以内，并保留玩家的 UUID。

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

未开始倒计时或处于僵尸化过程时，`remaining` 为 `none`。传给 SDK 的刻数不能为负。倒计时为零表示下一个满足条件的游戏刻就会尝试转化。仍须通过正常的生成检查。

`water` 适用于眼睛浸在水中的 `zombie`、`husk` 和 `frostbite`。`powder_snow` 适用于身处细雪中且未穿戴防冻装备的 `skeleton`、`zombie`、`husk` 和 `drowned`。传入 `none` 可停止转化并清除暴露记录。禁用 AI 会暂停这两种转化。脱离相应环境后，下一个 AI 刻会清除该转化的进度。对不在相应环境中的生物启动转化也是如此。

`cure` 可开始治疗 `zombie_villager` 或调整剩余时间。禁用 AI 后治疗仍会继续。只有开始治疗时才会移除虚弱并施加力量效果。用 `quiet` 可关闭开始治疗的音效。力量效果有独立的持续时间。治疗途中重新加载该生物会再次施加治疗开始时的效果，力量的持续时间可能会延长。

`credit` 可在治疗过程中更改记录的玩家。向 `cure` 或 `credit` 传入 `none` 可清除玩家记录。全为零的 UUID 仍算作已指定玩家。`retime_cure` 保留原玩家，若尚未开始治疗则在不指定玩家的情况下开始。`stop_cure` 停止治疗并清除玩家记录。

对 `piglin`、`piglin_brute` 和 `hoglin`，`zombification` 可设置已经过的刻数（0 到 300）、免疫状态或两者。`running` 取决于生物脚下的生物群系、AI 和免疫状态。达到 300 后，下一个满足条件的游戏刻会触发转化。若生物处于安全的生物群系中或具有免疫力，下一个 AI 刻会将计数归零。

## 生物计时 {#mob-timers}

`calcite.mob_timers` 与生物转化使用相同的 `live` 权限和保护规则。选中的字段会立即同时更新，只有发生变化时才返回 `true`。下例熄灭手动点燃的引信并将进度清零。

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

只清除 `ignited` 会让苦力怕开始收缩，AI 可以再次触发膨胀。禁用 AI 后引信仍会计时，爆炸由正常的游戏刻触发。`elapsed` 不能超过修改后的 `duration`（1 到 32767 刻）。进度和方向不会保存。客户端不会收到进度和 `duration`，因此它显示的膨胀可能与修改后的引信不一致。高压状态会使基础半径（0 到 64）翻倍。

向 `MobTimer.limit_vex` 传入 `none` 可取消恼鬼的生存时限。`age_endermite` 设置末影螨已存活的刻数。只有持久保留会暂停计数。达到 2400 后，即使要求持久保留或禁用了 AI，下一刻仍会移除末影螨。`cooldown_allay` 设为 -1 可暂停悦灵复制，设为 0 则允许复制。`reset_allay` 将冷却时间设为 6000 刻。

用 `BeeTimers.read` 和 `BeeEdit` 读取和修改蜜蜂的状态。将 `nectar` 设为 `true` 会把 `without_nectar` 清零。携带花蜜时该值不能为正。将 `anger_ticks` 清零会结束愤怒，启用 AI 的蜜蜂会在下一刻放弃目标。AI 仍可让蜜蜂再次发怒。`since_sting` 不会保存。禁用 AI 后，蜇刺后和无花蜜的计时暂停，进巢倒计时仍会继续。当愤怒时间为正数时，结束时刻也必须为正数且在 `i64` 的范围内。

| SDK 类型 | 读取 | 修改 |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## 生物状态 {#mob-states}

自 API 1.175 起，`calcite.mob_states` 可以读取和更改生物正在做什么。访问权限和保护规则与[生物计时](#mob-timers)相同。更改立即生效，就像由生物自身的 AI 作出的一样。启用 AI 时，下一刻可能再次改变它。带有 `NoAI` 的生物会保持姿势，但计数仍会继续。下例让熊猫坐下，约半秒后打喷嚏。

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

`PandaEdit` 和 `FoxEdit` 只更改你选择的字段。把表中的 `LIVE_FIELD_*` 传给 `MobState`，例如 `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` 会让猫躺下。`is_on` 读取是否开启，`count` 读取数值。

| 生物 | 可读取和更改 | 仅可读取 |
| --- | --- | --- |
| 熊猫 | `PandaState`, `PandaEdit` | |
| 狐狸 | `FoxState`, `FoxEdit` | |
| 嗅探兽 | `SnifferState` | |
| 铜傀儡 | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| 羊驼 | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| 悦灵 | `AllayDance` | |
| 蝙蝠 | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| 海豚 | `dolphin_treasure`, `lead_dolphin` | |
| 青蛙 | `frog_tongue`, `aim_frog_tongue` | |
| 猫 | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| 狼 | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| 马、驴、骡、亡灵马 | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| 北极熊 | `LIVE_FIELD_REARING` | |
| 骆驼 | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| 鹦鹉螺 | `LIVE_FIELD_DASHING` | |
| 美西螈 | `LIVE_FIELD_PLAYING_DEAD` | |
| 炽足兽 | `LIVE_FIELD_SHIVERING` | |
| 海龟 | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| 鳕鱼、鲑鱼、热带鱼 | | `School` |
| 绵羊、哞菇、沼骸、雪傀儡 | | `LIVE_FIELD_SHEARABLE` |
| 硫方怪 | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| 任何生物 | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| 末影人 | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| 守卫者 | `Laser` | `LIVE_FIELD_MOVING` |
| 唤魔者 | `Spell`, `wololo_target`, `set_wololo_target` | |
| 幻术师 | `Spell` | |
| 女巫 | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| 女巫、灾厄村民、劫掠兽 | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| 猪灵 | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| 掠夺者、恼鬼、恶魂 | `LIVE_FIELD_CHARGING` | |
| 凋灵 | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| 嘎枝 | | `LIVE_FIELD_ACTIVE` |

熊猫打滚 32 刻后停止，并且只在坐着且拿着东西时进食。启用 AI 且没有存活目标的狐狸会在下一刻停止伏低身子和歪头。启用 AI 的美西螈会装死 200 刻。马会一直用后腿站立，直到你关闭 `LIVE_FIELD_REARING`、有人骑上它或它自行扬起前蹄。开启 `LIVE_FIELD_DASHING` 会开始冷却，但不会推动它。要推动它，请使用 `live_entity_motion`。`SnifferState.Digging` 会在 120 刻后掉落种子。`GolemState` 只会让铜傀儡活动手臂，不会移动物品。

悦灵跳舞需要启用 AI，并且距离不到 10 格处有唱片机。唱片机不必正在播放。`AllayDance.start` 对其他方块返回 `bad_argument`，对禁用 AI 或处于恐慌中的悦灵返回 `conflict`。唱片机停止播放、被破坏或距离过远时，悦灵会自行停下。

`Caravan.join` 让羊驼离开原来的商队，直接排到另一只羊驼后面。如果那里已有羊驼，返回 `conflict`；如果商队会连成一圈，返回 `bad_argument`。只要其中一只会改变的羊驼受到保护，就什么都不会改变。加入商队不会让羊驼开始走动。已经跟着商队行走的羊驼会继续跟在新的前一只后面，前提是最前面的羊驼拴着拴绳。

蝙蝠经常自行选择另一个方块，因此要引导它，请每一刻都调用 `fly_bat`。`aim_frog_tongue` 只会让舌头对准目标，不会吃掉任何东西。被喂食的海豚出发时会寻找新的宝藏。

守卫者的攻击从 -10 开始计数。激光在 0 时开启，在 80 时命中，远古守卫者为 60。`Laser.set_ticks` 会把攻击提前或推后，`Laser.turn` 只会显示或隐藏激光。没有目标时，设置刻数或开启激光会返回 `conflict`。女巫的 `LIVE_FIELD_DRINKING_TICKS` 只能在它喝药水时更改。

`Spell.show` 会让灾厄村民以法术的颜色抬起双臂，不会真正施法。`set_wololo_target` 接受存活的绵羊，只在唤魔者施放该法术期间有效。猪灵找到战斗对象时会提前停止跳舞。凋灵两侧的头颅会向你指定的目标射击，前提是目标在 30 格内且可见。中间的头颅会在下一刻恢复为凋灵自己的目标。

如果生物已不能攻击其目标，例如玩家切换到了创造模式，`mob_target` 会返回 none。只有开启 `LIVE_FIELD_PORTALS` 后，凋灵才会穿过传送门。此设置不会保存，因此凋灵从另一侧出来后会恢复为关闭。

## 抛竿 {#fishing-casts}

`calcite.fishing` 中的 `Cast` 是一次抛竿的快照，包括钓鱼玩家的 UUID、鱼钩的状态、钩住的实体、距离鱼出现、咬钩或脱钩的刻数、水域是否算作开阔水域、抛竿时钓鱼竿的幸运和饵钓，以及之后的等待时间从什么范围抽取。读取时不检测水域，不抽取随机数，也不加载区块。

`Cast.read(ctx, hook)` 可在区域内使用，也可在拥有 `whole_world` 时使用。将它用于 [`"fishing_hook_state"` 和 `"fishing_hook_progress"`](events.md#entities) 的 `hook`。在前一个通知中，鱼钩仍处于即将离开的状态，但已经带有刚钩住的实体。live 实例使用 `Cast.live(ctx, hook)`，读取玩家自己的抛竿则使用 `Cast.of(ctx, player)`。玩家在所处世界中没有抛出鱼线时，`of` 返回 `none`。

浮在水中的鱼钩同一时间只有一个倒计时。鱼开始靠近前，`timer` 为 `Wait`，咬钩前为 `Approach`，之后直到脱钩为 `Bite`，各自带有剩余刻数。为 `none` 时，游戏会在鱼钩下一次处于水中的刻抽取下一次等待时间。离开水后倒计时暂停。降雨可能加快等待和靠近，上方的遮挡可能使其变慢，因此请以通知为准，不要按时间推算。

只有 live 实例可以修改抛竿。下例将较长的等待时间缩短到 100 刻。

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

`retime` 将倒计时设为指定的刻数，只有倒计时因此改变时才返回 `true`。等待时间可以是 1 以上的任意数，靠近时间为 1 到 80，咬钩时间不能超过剩余的刻数。`restart` 结束靠近或咬钩，并抽取新的等待时间。两者都立即生效。其余部分由鱼钩接下来的各刻完成，照常播放声音、显示粒子并发出通知。`restart` 不会报告错过咬钩。有饵钓时，抽取结果可能为零或更小，此时 `timer` 保持为 `none`，直到鱼钩下一次处于水中的刻。

两者都会先将快照与鱼钩比较。如果现在进行的是另一个倒计时，或者剩余刻数不同，则不作任何修改并返回 `conflict`。请在每一刻以及每次修改后重新读取抛竿。钓鱼的玩家必须能用这次抛竿钓鱼：存活、不是旁观者、任意一只手拿着钓鱼竿，并且在鱼线长度之内。抛竿已不存在、已被替换或留在另一个世界时返回 `stale_handle`，区块未完全加载时返回 `not_found`，鱼钩或玩家处受保护时返回 `conflict`。鱼钩正忙时也返回 `conflict`。服务器用多个线程处理实体时，在 `LIVE_CALL_ENTITY_TICK` 期间所有鱼钩都处于忙碌状态，此时请改用 `LIVE_CALL_TICK_END`。

`CastEdit` 选择一次抛竿之后的等待时间和靠近时间从什么范围抽取。在抛竿的同一刻应用，第一次等待也会使用它。在下例中，无论使用什么钓鱼竿、天气如何，这次抛竿的每条鱼都会在水中等待 40 到 80 刻后开始靠近。

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastEdit}

pub fn steady(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let edit = CastEdit { wait: some((40, 80)), lure: some(false), rain: some(false), sky: some(false) }
    return try edit.apply(ctx, cast.hook)
}
```

| `CastEdit` | 在 `Cast` 中 | 游戏自身的值 | 选择的内容 |
| --- | --- | --- | --- |
| `wait` | `wait_range` | 100 到 600 | 鱼开始靠近前的刻数，未扣除饵钓。至少为 1。 |
| `approach` | `approach_range` | 20 到 80 | 鱼咬钩前的刻数，1 到 80。 |
| `angle` | `angle_range` | 0 到 360 | 鱼出现的方向，-360 到 360 度。0 在鱼钩的南侧，90 在东侧。之后会逐渐偏离。 |
| `lure` | `lure_counts` | `true` | 钓鱼竿的饵钓是否缩短等待时间。 |
| `rain` | `rain_counts` | `true` | 降雨是否使鱼加快。 |
| `sky` | `sky_counts` | `true` | 上方的遮挡是否使鱼变慢。 |

省略的项目保持不变。`apply` 先检查整个修改，只有发生变化时才返回 `true`。与上文一样，钓鱼的玩家必须能用这次抛竿钓鱼，但鱼钩处于什么状态都可以。正在进行的倒计时会继续，要立即从新的范围抽取，请调用 `restart`。如果饵钓有效，最长等待时间必须大于 `cast.lure`。否则永远不会有鱼出现，`apply` 会返回 `bad_argument`。

这些设置对这次抛竿的每条鱼都有效，鱼钩进入另一个世界时也会保留。下一次抛竿从游戏自身的值开始。没有人修改的抛竿，抽取的随机数与没有插件时相同。任何插件都无法让鱼开始靠近或咬钩，无法选择新一次咬钩的时长，也无法把实体挂到鱼钩上，`"projectile_launch"` 也不能选择这些设置。

战利品表以 `open_water` 为准。游戏只在鱼靠近或咬钩时检测水域，一次检测不合格后，结果会保持到这条鱼离开为止。其他时候无论水域如何都为 `true`。有 `attached` 而没有 `caught`，表示该实体在另一个区域，或已不存在，后一种情况鱼钩会在下一刻发现。倒计时和设置都不会保存。

| SDK | 函数 |
| --- | --- |
| `Cast.read` | `entity_fishing_hook` |
| `Cast.live` | `live_hook_state` |
| `retime` | `live_hook_timer_set` |
| `restart` | `live_hook_restart` |
| `CastEdit.apply` | `live_hook_edit` |

live 实例还可以[拉动鱼线或收竿](live-instance.md#entities)。

## 调用 {#calls}

每个接受实体的调用在实体已不存在时还可能以 `stale_handle` 失败，在句柄不是实体句柄时还可能以 `bad_handle` 失败。进行更改的调用需要 `world_write`。一次调用中生成的实体，可以在同一次调用的后面部分更改。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `entity_snapshot(entity)` | 读取实体，如上所述。 | `stale_handle`、`out_of_region`。 |
| `entity_weapon(entity)` | 读取当前来源和可选堆栈。 | `out_of_region`，其他类型返回 `bad_argument`，调用无法访问该视图时返回 `unsupported` 或 `wrong_phase`，超过 1 MiB 时返回 `budget_exceeded`。若该实体由其他线程处理，则返回 `conflict`。 |
| `entity_fishing_hook(hook)` | 像 [`Cast.read`](#fishing-casts) 一样读取鱼钩。 | 其他实体返回 `bad_argument`。`out_of_region`。 |
| `entities_in_box(world, box)` | 玩家按加入顺序排列，其余实体按 ID 排列。 | 方框中有任何区块在区域之外时返回 `out_of_region`。方框的最小角和最大角颠倒，或超过 1024 个区块时返回 `bad_argument`。世界未加载时返回 `stale_handle`。 |
| `entity_filter(spec)` | 返回 `spec` 所要求内容的过滤器。`spec` 是包含 `types`、`type_tag` 和 `category` 的 NBT 复合标签，均可省略。相同的 `spec` 总是得到同一个过滤器。[`@entity_filter`](events.md#entity-filters) 会调用它。 | 未知的键或类别、类型错误的值返回 `bad_argument`。字节不是 NBT 复合标签时返回 `bad_layout`。一个插件超过 64 个过滤器返回 `budget_exceeded`。加载之后，插件从未创建过的过滤器返回 `not_found`。 |
| `entity_matches(entity, filter)` | 实体（无论是否为玩家）是否通过过滤器。 | 过滤器不属于本插件时返回 `bad_handle` 或 `stale_handle`。`out_of_region`。 |
| `entity_spawn(world, kind, at, nbt)` | 将本区域内的召唤加入队列，与 `/summon` 相同，并返回句柄。`nbt` 是包含额外数据的 NBT 复合标签，也可以为空。 | 类型不能召唤，或和平难度不允许该类型时返回 `denied`。位置在世界之外、`nbt` 带有 `Passengers`，或标签不是复合标签时返回 `bad_argument`。字节不是单个 NBT 标签时返回 `bad_layout`。`kind` 不是实体类型时返回 `bad_handle`。世界未加载时返回 `stale_handle`。`out_of_region`。在 `mob_ai` 调用中返回 `wrong_phase`；死亡发生在实体刻更新期间时，在 `"player_death"` 处理函数中也返回 `wrong_phase`。 |
| `entity_remove(entity)` | 移除非玩家实体，不杀死实体，也不掉落物品。 | 对玩家返回 `denied`。`out_of_region`。 |
| `entity_teleport(entity, to)` | 传送本区域内的实体。玩家跨区域传送在屏障处交接。 | 位置在世界之外，或角度不是有限值时返回 `bad_argument`。世界句柄有问题时返回 `bad_handle` 或 `stale_handle`。在 `"player_teleport"` 处理函数中返回 `denied`。`out_of_region`。 |
| `entity_set_velocity(entity, velocity)` | 设置速度，单位为格每游戏刻。 | 某个轴的值不是有限值，或绝对值超过 10 时返回 `bad_argument`。`out_of_region`。 |
| `entity_swing(entity, hand, kind, duration, to_self)` | 安排挥臂，不重置攻击强度。主手为 0，副手为 1。动作类型 0 表示无动作，1 表示挥击，2 表示刺击。时长以游戏刻为单位。设置 `to_self` 可让玩家本人也看到动作。在上一次挥臂的前半段，或玩家手中的物品禁止挥臂时，调用仍会成功，但不会挥臂。挥臂无法提前结束，因此时长较长的挥臂会在其前半段遮住该实体的其他挥臂。 | 目标不是生物、手或动作类型未知，或时长为负数时返回 `bad_argument`。`out_of_region`。 |
| `projectile_hit_entity(projectile, target, use_point, at)` | 请求让弹射物命中另一个实体。触发 `projectile_hit` 前，服务器会再次检查两个实体、所在区块、区域及保护规则。取消命中会让弹射物穿过目标。如果弹射物在飞行中本来就无法命中该目标，则不会发生任何事，例如目标是物品或标记实体、其主人不能伤害的玩家，或弹射物是卡在方块中的箭、已造成过伤害的三叉戟。指定的点仅决定落地游戏事件的位置，不会移动弹射物或推进飞行。 | 非弹射物、命中自身或坐标无效时返回 `bad_argument`。世界不同或指定点在区域外时返回 `out_of_region`。 |
| `entity_damage(entity, amount, source, attacker)` | 按服务器规则造成伤害，与 `/damage` 相同。`source` 是伤害类型，`attacker` 是本区域内的生物，没有攻击者时为空句柄。伤害不归功于任何玩家，但最近 100 个游戏刻内被玩家伤害过的生物仍计为该玩家的击杀。 | 伤害量为负或不是有限值、`source` 不是伤害类型，或攻击者是玩家或有主人的驯服动物时返回 `bad_argument`。`out_of_region`。 |
| `entity_damage_with(entity, amount, source, context)` | 用 `DamageSource` 将命中加入队列。`damage_type` 是伤害类型句柄，`direct` 是直接造成伤害的实体，`attacker` 是攻击者，标志 512 表示有坐标。其他标志和 `reserved` 必须为零。传入最多 4096 字节的网络 NBT 复合标签。即使届时 `direct` 或 `attacker` 已不存在，命中仍然有效，例如雪球在自身命中之后。 API 1.128. | 来源、数值或长度无效时返回 `bad_argument`。NBT 无效时返回 `bad_layout`。可能返回 `out_of_region`。生物自己的回合内不可用。 |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | 将受击动画加入队列，不造成伤害或击退。每次调用指定一名观看者，或用 `none` 向所有追踪该实体的玩家显示。玩家不会追踪自己，因此要让受击玩家本人也看到，请启用 `to_self`。`yaw` 是攻击的来向，从正前方起顺时针计量，单位为度。它只会让受击玩家自己的视角倾斜，其他人在任何角度下看到的动画都相同。 | 实体不是生物或角度不是有限数值时返回 `bad_argument`。观看者已离开或已死亡时返回 `stale_handle`。实体或观看者在区域外时返回 `out_of_region`。 |
| `entity_heal(entity, amount)` | 恢复生命值，不超过上限。 | 数值为负或不是有限值时返回 `bad_argument`。`out_of_region`。 |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | 施加状态效果。`duration` 以游戏刻为单位，-1 表示无限。`flags`：1 环境效果，2 显示粒子，4 显示图标。 | 持续时间为 0 或小于 -1、放大等级不在 0 到 255 之间，或使用其他标志时返回 `bad_argument`。`out_of_region`。 |
| `entity_remove_effect(entity, effect)` | 移除状态效果。 | 传入的不是状态效果时返回 `bad_argument`。`out_of_region`。 |
| `entity_nbt_read(entity)` | 实体的 NBT，与 `/data get entity` 显示的相同。 | `out_of_region`。超过 1 MiB 时返回 `budget_exceeded`。 |
| `entity_nbt_merge(entity, nbt)` | 将 NBT 合并到实体中，与 `/data merge entity` 相同。 | 对玩家返回 `denied`。字节不是单个 NBT 标签时返回 `bad_layout`，不是复合标签时返回 `bad_argument`。`out_of_region`。超过 1 MiB 时返回 `budget_exceeded`。 |
| `entity_nbt_remove(entity, name)` | 在应用更改时删除一个字段。例如，`CustomName` 可去掉自定义名称。点号也是名称的一部分。字段不存在时不做任何操作。实体下次保存时可能会写入默认值。删除掉落物的 `Item` 会使该掉落物消失。 | 对于玩家或 `id`、`UUID`、`Pos`，返回 `denied`。名称为空或超过 65535 字节时返回 `bad_argument`。`out_of_region`。 |

在不能更改实体的调用中（例如权限检查），这些更改还会返回 `wrong_phase`。在 `"mob_ai"` 调用中，对已存在实体的更改只对正在行动的生物有效（[生物 AI](providers.md#mob-ai)）。

读取包含玩家的 NBT 和自定义实体保留的键。合并会保留实体的 UUID，与命令一样不能修改玩家。选择器接受已注册的类型，例如 `@e[type=my_plugin:wisp]`。如果保留键与自定义数据槽同名，且其值符合该槽的编解码器，就用该值填充数据槽。

下面的插件会让玩家点击的钟周围 8 格内的所有生物发光：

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

它需要 `events` 和 `world_write`。靠近区域边缘时，方框可能超出该区域，此时 `entities_in_box` 以 `out_of_region` 失败。

## 伤害与恢复 {#damage-and-recovery}

在 `entity_damage` 事件处理函数中调用 `explain_hit`，查看一次命中的详情。事件的 `amount` 是盾牌和护甲减伤前的伤害量。在冷却期间，这个值可能只包含超出上次命中阈值的部分。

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

`HitDetails.read(ctx)` 也可用于 `entity_death` 和 `player_death`。可见的 `origin` 可能来自直接命中的实体。`explicit_origin()` 只返回命中时明确指定的坐标。两者都会省略所在区域之外的位置。

要用 `world_write` 将一次命中加入队列，请指定已注册的 `damage_type` 并调用 `HitRequest.queue(ctx, target, amount)`。指定 `attacker` 时必须同时指定 `direct` 实体。两者都不能是玩家或有主人的动物。服务器会应用伤害规则，这次命中仍可能被取消。

在区域或服务器调用中使用 `Recovery.read(ctx, entity)`，在实时调用中使用 `Recovery.live(ctx, entity)`。对于玩家、生物和盔甲架，`last_hurt` 是再次受击时的伤害阈值，可能与实际损失的生命值不同。

只改数量会保留原有计时。在实时调用中将数量和计时一并清零，可以立即移除身上的箭和蜂刺。`damage_cooldown` 和 `last_hurt` 保持不变。仅在实际发生变化时返回 true。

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

## 实体模板 {#entity-templates}

`EntityTemplate.parse(ctx, text)` 最多可读取 64 KiB 的 SNBT，嵌套深度上限为 64 层。已有复合标签时可用 `EntityTemplate.from_nbt(ctx, tag)`。两个方法都会用字符串 `id` 查找实体类型。`id()` 返回完整名称，`nbt()` 返回一份新副本。模板可以留到下次调用时使用。

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

位置在生成实体时指定。模板的根标签中不能有 `Pos`、`leash` 和 `RaidId`。`UUID`、`UUIDMost`、`UUIDLeast`、`Passengers`、`Riding` 和 `RootVehicle` 在所有层级都是保留字段，包括自定义数据内的字段。其他引用（例如主人、队伍或大脑记忆）会原样复制。

`spawn` 会重新查找名称，并在区域中，或在拥有 `whole_world` 的服务器调用中执行 `entity_spawn`。它需要 `world_write`。只提供 ID 时会使用通常的生成默认值。解析时不会检查该类型能否被召唤。每个获准的请求都会预留一个新句柄。调用结束后，世界仍可能拒绝生成该实体。

## 展示实体与交互实体 {#displays-and-interactions}

`calcite.displays` 编辑会随世界保存的实体，所有追踪该实体的玩家都能看到更改。使用 `RegionCtx` 或具有 `whole_world` 权限的 `ServerCtx`。生成和编辑需要 `world_write`，在当前步骤结束时生效。如果只想让一位玩家看到，请使用虚拟对象。

`DisplayState.read` 返回变换、光照和展示内容。展示实体的宽度和高度用于判断是否剔除渲染。交互实体的宽度和高度则会改变判定箱。`Interaction.read` 还会返回上一次攻击和使用的记录，每条已有记录都含有玩家 UUID 和发生时的游戏刻。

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

每次调用 `DisplayEdit.apply` 时，最后一个参数都会重新指定插值开始前的延迟，单位为游戏刻。服务器将此值发送给观察者，但不会保存。`teleport_duration` 接受 0 到 59 游戏刻。`Brightness` 分别设置方块光照和天空光照，取值范围均为 0 到 15。`clear_brightness` 会移除该设置，让展示实体重新使用世界光照。编辑器会拒绝负的尺寸和持续时间、包含非有限值的变换以及长度为零的旋转四元数。

`DisplayEdit.update` 通过 `entity_display_update` 将一个已有展示实体的设置改动加入队列，无需重新加载其内容。此操作需要 `world_write`。这个例子返回原来的开始延迟，并用各轴统一缩放 2 倍的矩阵替换原来的变换。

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

至少指定一项设置。不要传入 `text`、`block`、`style` 或 `item_display`。使用 `matrix` 时按行传入 16 个 `f32` 值，并省略 `transformation`。用 `clear_brightness` 恢复世界光照，将 `glow_color_override` 设为 `some(-1)` 可清除发光颜色设置。

`interpolation_delay` 调用 `entity_display_delay` 读取服务器记录的有符号开始延迟，单位为游戏刻。它无法获知客户端还剩多少时间。省略 `start_interpolation` 时，客户端保留原来的开始时间。此时更改 `width`、`height`、`view_range`、`glow_color_override` 和 `teleport_duration` 不影响正在播放的动画，而更改变换、`billboard`、`brightness`、阴影设置或 `interpolation_duration` 会让动画跳变。要在动画中途更改这些设置，请把延迟设为 `some(0)`，并把 `interpolation_duration` 设为剩余的游戏刻数。`DisplayEdit.update` 也可用于同一次调用中生成的展示实体，或 `entity_spawn` 处理函数收到的展示实体。显式指定延迟会重新开始插值，即使再次指定零也一样。设置 `teleport_duration` 后，等一次实体追踪更新再移动展示实体。

`entity_display_update` 接受一个不超过 4096 字节的无名 NBT 复合标签。使用存档中的字段名，还可传入 int 类型的 `start_interpolation`。`interpolation_duration`、`teleport_duration` 和 `glow_color_override` 为 int。`billboard` 为字符串。`view_range`、`shadow_radius`、`shadow_strength`、`width` 和 `height` 为有限的非负 float。`brightness` 使用含有 `block` 和 `sky` 两个 int 的复合标签，传入字节 `0b` 可清除设置。`transformation` 接受按行排列的 16 个 float 组成的列表，或包含四个 float 列表的复合标签，其中 `translation` 和 `scale` 各有 3 项，`left_rotation` 和 `right_rotation` 各有 4 项。

要使用 `ItemEdit`，请将 `DisplayKind.Item(some(stack))` 传给 `DisplayEdit.spawn`。之后可以修改 `item_display` 并保留物品堆。合并物品组件无法保证完整替换物品堆。展示方块时请传入已解析的 `BlockData`。

## 给生物的命令 {#mob-orders}

插件不必替换生物的 AI，也能告诉它做什么。在事件、任务和命令中，`mob_navigate`、`mob_stop`、`mob_look_at`、`mob_set_target` 和 `mob_attack` 可用于区域内的任何生物，需要 `providers` 能力和 1.45 及以后的宿主。下面的插件会让铁傀儡追击攻击其他玩家的玩家：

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

生物会在下一次思考时执行命令一次。它自己的 goal 或 Brain 仍会运行，之后可能改变它的路径或目标，所以要让它一直照做，就再次给出命令。每种命令只有最后一次有效。如果有 [`"mob_ai"` 提供者](providers.md#mob-ai)替换或包装了该类型，其 `act` 给出的命令优先于在这里给出的同种命令。

如果生物在下一回合不思考（例如带有 `NoAI`），或它所在的区块不运算实体，命令会被丢弃。`/tick freeze` 期间命令会等待。不是生物的实体返回 `unsupported`，末影龙和人体模型也是如此。其他区域中的生物返回 `out_of_region`。生物会选定哪些目标、`mob_attack` 能击中什么，都与[生物 AI](providers.md#mob-ai)相同。

### 生物路线 {#mob-routes}

`Route.find` 给出生物前往某个方块会走的路线，按它自己的体型、路径代价和上限计算，不会移动任何东西。`Route.current` 给出生物当前所走的路线，`follow` 让它沿一条路线走。下面的函数只在生物能以最多 24 个方块的路线到达大门 2 个方块以内时，才让它前往大门：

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

搜索从生物所在的位置开始。行走的生物必须站在地面上、处在液体中或骑乘着什么。搜索只读取已加载的区块，和生物自己的搜索一样，最多访问 `most_nodes` 个方块。如果目标无法到达，`arrives` 为 false，路线在搜索到达的最近处结束。没有路线、生物现在无法搜索或目标位于世界边界之外或在未加载的区块中时，得到 `none`。要找通往某个实体的路线，请传入它所在的方块。每次搜索的开销与生物自己的一次搜索相同，所以不要每刻都为每个生物搜索。

路线是一份快照。方块会改变，生物也会移动，因此它在出发时会重新搜索路线，只有路线仍在同一个方块结束时才会走，否则保持原来的行为。命令不返回结果，请在之后的刻中读取 `Route.current`，看生物是否出发。`follow` 与 `mob_navigate` 和 `mob_stop` 属于同一类命令。

`Route.start` 在一次调用中完成搜索并让生物出发，并返回它是否会走。生物在调用返回时开始沿路线走，所以只要同一次调用没有同时改变途中的世界，答案就成立。没有路线、目标位于世界边界之外或在未加载的区块中，或生物现在无法出发（例如带有 `NoAI`）时，结果为 false。之后，它自己的 goal 仍可能再次改变路线，与其他命令之后一样。

`RouteRules.read` 给出生物的移动方式、上限以及它的路线可以做什么。`RouteEdit` 更改路线可以做什么。启用 `floats` 时，路线沿水面而不是水底经过。启用 `opens_doors` 时，路线可以穿过关闭的木门；启用 `passes_doors` 时，可以穿过打开的门。下面的函数让生物的路线避开所有的门：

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

更改在调用返回时生效，用于生物下一次搜索的路线。穿过关闭的门的路线并不会把门打开。这需要会开门的 AI，例如村民的 AI，而牛会停在门前。这些设置在生物保持加载期间有效，不会保存。有些设置由游戏自己更改，例如袭击中卫道士的门，这会取代你的设置。

| 函数 | SDK | 可用于 |
| --- | --- | --- |
| `mob_route` | `Route.current` | `region` 和 `server` 调用 |
| `mob_find_route` | `Route.find` | `region` 和 `server` 调用 |
| `mob_navigation` | `RouteRules.read` | `region` 和 `server` 调用 |
| `mob_start_route` | `Route.start` | `region` 调用，需要 `providers` |
| `mob_follow_route` | `Route.follow` | `region` 调用，需要 `providers` |
| `mob_set_navigation` | `RouteEdit.apply` | `region` 调用，需要 `providers` |

这些函数自 API 1.177 起提供。无法执行 `mob_navigate` 的实体返回 `unsupported`。如果有插件为该生物的类型[搜索路径](providers.md#pathfinding)，`mob_find_route` 也是如此，这样的生物也不会沿路线走。在提供者的调用中，例如 `mob_ai`，读取和 `mob_start_route` 返回 `wrong_phase`。在生物回合中途的事件中，例如它造成伤害时，读取可能返回 `conflict`。这时请改在下一刻的任务中读取。

### 生物行为 {#mob-behavior}

`Behavior.read` 告诉你生物是否自主行动、在和平难度下是否消失、是否处在日光下，以及它如何转头。`BehaviorEdit` 更改前两项。下面的函数让生物停在原地，并在和平难度下保留它：

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.mob_behavior.{Behavior, BehaviorEdit, Peaceful}

pub fn park(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    if not (try Behavior.read(ctx, mob)).acts { return false }
    try BehaviorEdit { acts: some(false), peaceful: some(Peaceful.Stays) }.apply(ctx, mob)
    return true
}
```

不行动的生物不运行 goal，不执行命令，也不搜索路径。它在被推动、被击中或下落时仍会移动，这一点与带有 `NoAI` 的生物不同；如果它的 goal 会让它浮水，它也会浮起。这两项选择会随生物保存，直到有插件取消为止。`Peaceful.ByType` 恢复为其类型的规则。

`in_daylight` 是游戏点燃亡灵生物时所用的判断：生物眼睛处足够明亮、位于露天、干燥且不在细雪中。它不包含每刻的随机概率，对处在那里的任何生物都成立，即使是从不燃烧的生物。

`mob_look` 是可以自定速度的 `mob_look_at`。`turn` 是头部每刻转动的度数，`tilt` 是上下转动的最大度数，两者都在 0 到 180 之间。`head_turn` 和 `head_tilt` 是生物自己使用的值。

| 函数 | SDK | 可用于 |
| --- | --- | --- |
| `mob_behavior` | `Behavior.read` | `region` 和 `server` 调用 |
| `mob_set_behavior` | `BehaviorEdit.apply` | `region` 调用，需要 `providers` |
| `mob_look` | `ctx.mob_look` | `region` 调用，需要 `providers` |

这些函数同样自 API 1.177 起提供。不是生物的实体返回 `unsupported`，末影龙和人体模型也是如此。在提供者的调用中，`mob_behavior` 返回 `wrong_phase`。

## 生物装备 {#mob-equipment}

`WornEquipment.read` 读取玩家以外的生物装备，也适用于盔甲架和人偶。在 live 实例中使用 `live`。每件物品都是独立的副本。`ItemEquipment.read` 会计入对物品堆的编辑。用 `ItemEquipment.defaults(ctx, id)` 查询新物品的默认值。没有指定槽位时，`preferred_slot()` 返回主手。示例统计匹配的修饰符数量，包括隐藏的修饰符。这个数量不代表护甲值。列表也包含不会生效的修饰符：属性和 ID 都相同时，后面的会取代前面的；已损坏的物品不会应用任何修饰符。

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

用 `ModifierEdits` 一次修改独立 `ItemEdit` 上的多个修饰符。以下示例会移除已有的旧护甲加成，并在脚部槽位增加 1 点护甲。如果 `armor` 属性已有 `trail:boots`，修改就会失败。要更新物品栏，需另行写回物品。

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

属性和修饰符 ID 共同标识一个条目。省略命名空间或以 `:` 开头的名称都使用 `minecraft`。不同属性可以使用相同的 ID。`insert` 按给定顺序追加新条目。`update` 要求该组合已存在，并在原处修改数值、运算和槽位，保留显示方式。`ItemEdit.modifier` 仍可添加或更新单个条目。

`remove` 接受属性和 ID 对。`remove_slots` 会整条移除适用于任一所选槽位的修饰符。`any` 包含所有槽位，`hand` 包含双手，`armor` 包含身体但不含鞍。其他条目的顺序保持不变。若属性和 ID 对重复、要更新的条目同时按槽位移除，或待提交的条目或其显示设置含有未知字段，则无法执行定向修改。单独使用 `replace` 可按顺序替换列表、消除重复项，或用 `some([])` 清空所有修饰符。显示方式有 `Default`、`Hidden` 和用于自定义文本及其样式的 `Override(Tag)`。

`apply` 会先验证修改后的整个物品。出错时保留待处理的修改。只有实际生效的列表发生变化时才返回 true。空修改、仅移除不存在的条目或提供等效列表时返回 false，并保留继承值和待处理的修改。

`MobEquipment.read(ctx, mob)` 获取生物已保存的装备和基础掉落概率快照。使用 `RegionCtx` 或 `ServerCtx`，后者需要 `whole_world` 权限。实体数据不得超过 1 MiB。玩家、盔甲架和假人不使用这种掉落判定。`occupied()` 按游戏顺序列出非空槽位，依次为双手、从脚到头的护甲、身体护甲和鞍。`item(ctx, slot)` 返回独立的物品副本或 `none`。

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

基础概率为 `0` 时跳过常规装备掉落判定。概率不超过 `1` 时，击杀必须归功于玩家，物品可能受到额外损伤。大于 `1` 时无需玩家击杀，物品保留原有损伤。附魔、消失诅咒和生物自身的战利品规则仍会影响实际掉落。生物捡起更好的物品时，也会按此概率决定是否掉落原来的物品。概率为 `0` 时，原来的物品会被销毁。

概率必须是有限的非负数。`set_drop_chance(slot)` 将概率恢复为默认值 `0.085`。同一槽位以最后一次编辑为准。`apply(ctx)` 通过一次 `world_write` 合并将改动排入队列，只写入编辑过的概率。在之后的回调中重新读取即可查看结果。实时实例使用 `MobEquipment.live(ctx, mob)` 和 `apply_live(ctx)` 立即应用改动。

两种调用都会重新读取生物数据。如果任一编辑过的槽位中的物品类型、数量或组件发生了变化，整个编辑操作都会失败并返回 `STATUS_CONFLICT`。在区域内，从检查结束到执行队列中的合并操作之间，装备仍可能发生变化。

`EquipmentEdit.live(ctx, entity)` 记录玩家以外的生物所在的世界、UUID、类型和已保存的装备。这个例子在一次操作中给守卫戴上头盔并配上剑。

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

用 `set` 可以编辑八个槽位中的任意一个。传入 `none` 可清空该槽位。`replace_armor` 接受一个 `ArmorContents`，替换从脚到头的四个槽位。`clear_armor()` 清空这四个槽位，`clear()` 清空全部八个槽位。

`apply`（`live_equipment_apply`）检查世界、UUID 和类型是否仍然匹配。它只核对本次编辑涉及的槽位中已保存的物品。发生冲突或遇到不支持的物品堆时会报错。所有改动要么立即一起生效，要么全部不生效。有改动时返回 `true`，原本就一致时返回 `false`。

`quiet` 默认为 `false`。传入 `true` 只会关闭本次编辑新产生的装备音效。各槽位能放什么物品遵循普通命令的规则。生物不一定会使用放入的物品。掉落概率保持不变。

## 盔甲架 {#armor-stands}

`ArmorStand.read(ctx, stand)` 返回六个部位的旋转角度，包括手臂和腿部的非零默认值，以及 `small`、`arms`、`base_plate`、`visible` 和 `marker` 标志。使用 `RegionCtx` 或拥有 `whole_world` 权限的 `ServerCtx`。修改需要 `world_write` 权限。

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

角度以度为单位，必须是有限值。每个指定的部位都会设置三个轴的角度，省略的轴默认为零。其他部位和装备保持原样。使用 `edit.spawn(ctx, world, at)` 创建盔甲架，在后续调用中读取或编辑它。整圈会被去掉，因此 405 读回时为 45。

`state.locked(slot, lock)` 检查手部或盔甲槽位上明确设置的锁。`Disabled` 让游戏在选择物品放置位置时跳过该槽位。`Add` 禁止向空槽位放入物品，`RemoveOrReplace` 保护已有物品的槽位。隐藏手臂和标记模式也会影响玩家交互。命令仍然可以更换装备。发射器只检查 `Disabled`，而它无法保护主手中的物品：请为此使用 `RemoveOrReplace`。向 `set_lock` 传入 `false` 即可解除锁定。所有锁都保存在同一个整数中，请在一次编辑中完成所有锁定更改。同一回调中的第二次编辑以原来的锁为基础，会撤销第一次编辑对锁的更改。

## 自定义实体类型 {#custom-entity-types}

插件[注册](registries.md)的实体类型由 `entity_spawn` 生成；如果它是 `summonable`，也可以由 `/summon` 生成。它的实体有位置、朝向、标签以及每个实体都有的其他内容，大小是该类型的大小，可以是 0 × 0。它会停在原处，除非该类型有 [`physics` 回调](registries.md#callbacks)，由该回调在每个游戏刻移动它。保存时，它会保留服务器不读取的每个键，比如插件自己的键。

通过[重映射](raw-packets.md#registry-remapping)认识自定义类型的客户端会收到该类型。其他客户端在 `add_entity` 中收到原版 `template`，省略时则不会收到该实体。没有 `modded_clients` 时，`width`、`height` 和 `eye_height` 必须与模板一致，否则注册返回 `bad_argument`。模板范围内的 `data` 槽必须使用同索引的序列化器；超出模板的槽不会发送给原版客户端。存档保留自定义类型的 ID。

### 生物 {#mobs}

定义中带有键 `mob` 的类型就是一种生物：它以原版的某种生物为基础，有自己的类型、属性和掉落物。它的行走、战斗、繁殖、状态效果、盔甲和保存方式都与作为基础的生物相同。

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

`/summon brutes:brute` 和 `entity_spawn` 都会生成一只。`mob` 从 API 1.48 开始提供。更旧的服务器仍会加载插件，但会忽略 `mob`，只生成一个普通实体。如果插件不能接受这种情况，请在加载时确认 `ctx.abi_version()` 不小于 `0x10030`，即 1.48。

| `mob` 中的键 | 含义 |
| --- | --- |
| `base` | 作为基础的生物：`minecraft:zombie`、`minecraft:skeleton`、`minecraft:spider`、`minecraft:cow`、`minecraft:pig`，从 API 1.51 起还有 `minecraft:sheep`、`minecraft:chicken`、`minecraft:wolf`、`minecraft:creeper`、`minecraft:enderman` 或 `minecraft:iron_golem`。从 API 1.55 起还有 `minecraft:blaze`、`minecraft:phantom`、`minecraft:ghast`、`minecraft:vex`、`minecraft:squid`、`minecraft:glow_squid`、`minecraft:dolphin`和 `minecraft:guardian`。 |
| `attributes` | 各属性的基础值（默认与基础生物相同）。生物生成时生命值是满的。`minecraft:scale` 改变它的大小，原版客户端也会照此显示。基础生物和 `goals` 中的 goal 都不提供的属性，或超出范围的值会被拒绝。 |
| `experience` | 玩家杀死它时掉落的经验，最多 1,000,000（默认与基础生物相同）。 |
| `name` | 客户端没有该类型的译名时显示的名称。 |
| `goals` | 它的行为：`'base'`（默认）、`'none'` 或 [goal 列表](#goals-of-its-own)。 |
| `sounds` | 它的声音：`ambient`、`hurt`、`death` 和 `step`，各为一个声音的 ID 或 `'none'`（默认与基础生物相同），以及 `ambient_interval`，即发出环境声后至少安静多少刻。不属于 `minecraft:` 的 ID，只有资源包中含有该声音的玩家才能听到。自 API 1.51 起可用。 |
| `spawns` | 它[自然生成](#spawning-by-itself)的地点（默认不自然生成）。自 API 1.53 起可用。 |

除 `mob` 外，这样的类型还可以有 `callbacks`（仅限 `interact`）、`category`、`summonable`，与基础生物相同的 `width`、`height` 和 `eye_height`，以及 [`template` 和 `data`](#what-its-shown-as)。使用其他键注册时（包括在 `mob` 中），返回 `bad_argument`。

- **它被当作什么：** 基础生物。铁傀儡会攻击以僵尸为基础的生物，被这种生物杀死的村民可能变成僵尸村民。它属于基础生物所在的每个实体类型标签，数据包还可以把它加入更多标签。
- **选择器和谓词**按它自己的类型判断：`@e[type=zombie]` 不会选中以僵尸为基础的生物。
- **goal、路径和 AI：**[`goal_add`、`goal_remove`、`goal_move`](providers.md#mob-goals)、[`path_malus_set`](providers.md#path-costs)，以及对 `"mob_ai"`、`"pathfinding"` 和 `"combat"` 的声明都接受它的 ID，但对 `"physics"` 的声明不接受。类型必须先注册，因此在插件中要把它的部分放在这些之前。对基础生物的更改不会影响它。
- **玩家使用它时，**它的行为与基础生物相同，除非它的 [`interact` 回调](registries.md#callbacks)处理了这次使用。一次点击可能先为主手、再为副手调用它，因此请检查 `hand`。
- **掉落物**来自战利品表 `<namespace>:entities/<path>`（如果插件或世界的数据包中有），否则来自基础生物的战利品表。
- **它不会变成别的生物。** 水、细雪和闪电都不会把它变成其他生物，它不会召来增援，生成时也不会骑乘其他生物。它只与同类型的生物繁殖。
- **生物上限**按其 `category`（默认与基础生物相同）计算它。它只在 [`spawns`](#spawning-by-itself) 指定的地方自然生成。
- **客户端**看到的是它的 [`template`](#what-its-shown-as)（默认是基础生物），除非通过重映射认识该类型。

接受它的 ID 的调用和声明，以及它的 `interact` 回调，自 API 1.49 起可用。

属性随每只生物一起保存，因此修改定义只影响之后生成的生物。

### 自己的 goal {#goals-of-its-own}

`goals` 可以列出原版的 goal。这样该生物只有列出的这些，没有基础生物的任何 goal：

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

每个 goal 都有 0 到 1,000 的 `priority`（数值小的优先），以及下列键：

| goal | 键及默认值 |
| --- | --- |
| `FloatGoal`、`RandomLookAroundGoal` | 无。没有 `FloatGoal` 的生物会下沉。 |
| `WaterAvoidingRandomStrollGoal` | `speed` 1；`chance` 0.001，走向任意位置而不是陆地位置的概率 |
| `LookAtPlayerGoal` | `distance` 8；`chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1；`follow_unseen` false。它会给生物 `minecraft:attack_damage`，基础生物没有时为 2。不能以苦力怕为基础，因为它的近战攻击不造成伤害。 |
| `AvoidEntityGoal` | `target` `minecraft:player`；`distance` 6；`speed` 1；`near_speed` 1.2，7 格以内的速度 |
| `TemptGoal` | `items`，原版生物会跟随或食用的物品标签，例如 `#minecraft:wolf_food`（基础生物是动物时，默认是它的食物）；`speed` 1.2。它会给生物 `minecraft:tempt_range`，基础生物没有时为 10。 |
| `BreedGoal` | `speed` 1。仅限以牛、猪、羊、鸡或狼为基础。 |
| `FollowParentGoal` | `speed` 1.1。仅限以牛、猪、羊、鸡或狼为基础。 |
| `HurtByTargetGoal` | `alert` false，同类是否会一起参与 |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`；`interval` 10；`must_see` true |

`target` 是 `minecraft:player` 或某种原版生物，绝不包括该生物自己的类型。速度是其移动速度的倍数，最大为 3。这些 goal 运行时不会调用你的插件，`goal_add`、`goal_remove` 和 `goal_move` 可以与它们一起使用，名称以此处为准。`goals` 自 API 1.50 起可用。

限制：`distance` 为 1 到 64，`interval` 为 0 到 1,200 刻，`chance` 为 0 到 1，一个类型最多列出 32 个 goal。超出任何一项的类型都不会被注册，返回 `bad_argument`。

以恼鬼、幻翼、恶魂、鱿鱼或发光鱿鱼为基础的生物只靠基础生物自己的 goal 移动，因此它的 `goals` 只能是 `'base'` 或 `'none'`。以海豚或守卫者为基础的生物不能列出 `FloatGoal`、`WaterAvoidingRandomStrollGoal` 或 `PanicGoal`，这些用于会行走的生物。

### 客户端看到的样子 {#what-its-shown-as}

不认识该类型的客户端看到的是它的 `template`：基础生物，或你指定的另一种原版生物。

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

对服务器来说它仍是基础生物，大小也与基础生物相同，因此请选择大小相近的生物。客户端能看到它的名字、生命值、效果、火焰、装备和死亡；如果两者都可以是幼体，也能看到它是幼体。只有基础生物才有的东西，例如狼的项圈或守卫者的光束，客户端看不到。末影龙以及不是生物的实体不能作为 `template`。

`data` 为它提供自己的值，只发送给认识该类型的客户端。写法与[普通类型的示例](registries.md#callbacks)相同，但 `index` 要接在基础生物的最后一个之后：

| 基础生物 | 第一个 `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

这些值按名称保存在该生物 NBT 的 `calcite:data` 中。用 `{"calcite:data":{"brutes:mood":2}}` 调用 `entity_nbt_merge` 可以修改其中一个。缺少的值或不符合其编解码器的值按默认值处理。需要服务器注册表的编解码器（例如 `item` 和 `text`）会被拒绝。

`data` 和不同于基础生物的 `template` 自 API 1.55 起可用。

### 自然生成 {#spawning-by-itself}

`spawns` 列出该生物像原版生物一样自然生成的生物群系：

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| 键 | 含义 |
| --- | --- |
| `biomes` | 一个生物群系、一个前面带 `#` 的生物群系标签，或由它们组成的列表。世界中没有的会被跳过。 |
| `weight` | 在当地同一 `category` 的生物中被选中的频率，1 到 10,000。原版的猪在平原为 10。 |
| `min`、`max` | 一群的数量，1 到 64（默认为 1，`max` 默认与 `min` 相同）。在新区块之外，一群不会超过基础生物的上限，多数为 4。 |

- **光照、地面和空间**的要求与基础生物相同：以僵尸为基础的需要黑暗，以牛为基础的需要草方块和光照。不考虑它的 `scale`。
- **`category`** 决定尝试的频率。`monster` 每刻都可能出现，`creature` 则在新区块中出现，之后每 400 刻尝试一次。铁傀儡所属的 `misc` 中没有任何生物会自然生成，因此以它为基础的类型需要另一个 `category`。如果与基础生物的不同，它还决定生物是否保留：`creature` 会保留，其他类别在附近没有玩家时会消失。
- **结构**如果有自己的生物，例如下界要塞，就只会生成那些生物。

一个类型最多列出 32 项。值超出范围或不是 `summonable` 的类型不会被注册：`bad_argument`。`spawns` 自 API 1.53 起可用。

### 刷怪蛋和刷怪笼 {#spawn-eggs-and-spawners}

从 Calcite 1.2 起，刷怪蛋、刷怪笼和试炼刷怪笼可以使用插件中 `summonable` 类型的 ID，与原版类型相同。不是 `summonable` 的类型不会出现。

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **生物**出现的条件与基础生物相同：以僵尸为基础的生物在刷怪笼处需要黑暗，在和平难度下它的刷怪蛋不起作用。其他类型只需要能容纳其大小的空间。
- **`MaxNearbyEntities`** 计算的是它自己类型的实体，而不是基础生物的。
- **鼠标中键**会给创造模式玩家基础生物的刷怪蛋，其中带有该生物自己的 ID。
- **原版客户端**收到的是基础生物或 `template`，两者都没有时是 `minecraft:marker`。此时刷怪蛋的 `custom_data` 中以 `"calcite:entity"` 保存该类型的 ID。这个键属于服务器，请不要自行设置。
- **没有你的插件时**，刷怪笼会保留该类型并等待，刷怪蛋则会失去它，此后就是普通的刷怪蛋。

### 插件未加载时 {#while-the-plugin-isnt-loaded}

无论出于什么原因，只要你的插件没有加载，其类型的已保存实体就会留在世界存档中。它们不在世界里：玩家看不到，选择器找不到，生物上限也不会计入。插件恢复后，它们会带着原有的一切回来。

- **骑乘：** 骑在这类实体上的实体会随它一起回来，仍骑在上面。如果这个实体自己骑着别的东西，它会回到那东西旁边。
- **类型有变：** 每个实体都会成为你的插件届时以其 ID 注册的类型。生物保留已保存的生命值和属性，普通实体保留所有键。你不再注册的 ID，其实体会继续留在存档中。

参考文档（英文）：[entity](../../../../../docs/plugins/api/entity.md)。
