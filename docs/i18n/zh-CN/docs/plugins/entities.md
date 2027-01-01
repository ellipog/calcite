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

## 调用 {#calls}

每个接受实体的调用在实体已不存在时还可能以 `stale_handle` 失败，在句柄不是实体句柄时还可能以 `bad_handle` 失败。进行更改的调用需要 `world_write`。一次调用中生成的实体，可以在同一次调用的后面部分更改。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `entity_snapshot(entity)` | 读取实体，如上所述。 | `stale_handle`、`out_of_region`。 |
| `entity_weapon(entity)` | 读取当前来源和可选堆栈。 | `out_of_region`，其他类型返回 `bad_argument`，调用无法访问该视图时返回 `unsupported` 或 `wrong_phase`，超过 1 MiB 时返回 `budget_exceeded`。若该实体由其他线程处理，则返回 `conflict`。 |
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

## 面向整个服务器 {#for-the-whole-server}

获得 [`whole_world`](calling-the-host.md#the-whole-world) 的插件可以在服务器作用域的调用中做更多事情：读取实体的更多状态，并对实体执行游戏能执行的大部分操作。这些调用接受任何世界中的实体，也接受玩家，读取的是服务器此刻的状态。在其他地方，它们返回 `wrong_phase`。

| 调用 | 作用 | 失败时返回 |
| --- | --- | --- |
| `entity_body(entity)` | 实体保存的数据里没有的当前状态，以 NBT 复合标签返回，内容见下文。 | `stale_handle`。 |
| `entity_attribute(entity, attribute)` | 以 NBT 复合标签返回一个属性：`base`、计入所有修饰符的 `value`，以及 `modifiers`，每个修饰符有 `id`、`amount` 和 `operation`。 | 实体没有该属性时返回 `not_found`。 |
| `world_entities(world)` | 世界中每个已加载实体的 `EntitySnapshot`：先是按加入顺序排列的玩家，再是按实体 ID 排列的其他实体。 | 世界未加载时返回 `stale_handle`。 |
| `entity_act(entity, act, with)` | 对实体执行下文的一个[操作](#acts)。 | 没有该操作时返回 `bad_argument`。实体受 `set_guards` 保护时返回 `denied`。 |
| `world_act(world, act, with)` | 执行一个针对世界的操作。 | `bad_argument`。 |

`entity_act` 和 `world_act` 需要 `world_write`。下面的命令会扣掉一名玩家两颗心，无论其穿着什么，执行命令的人就是攻击者：

```calx
import calcite.{Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text, from_bytes, to_bytes}
import std.nbt.{Tag}

@plugin(id: "strike", name: "Strike", version: "0.1.0", api: "1.900")
pub struct StrikePlugin {
    strike: Strike
}

@command("strike")
pub fn strike(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can strike.")
    var with = LinkedMap<String, Tag>()
    with.insert(String("type"), Tag.String(String("minecraft:player_attack")))
    with.insert(String("amount"), Tag.Float(4.0f32))
    with.insert(String("final"), Tag.Float(4.0f32))
    with.insert(String("by"), Tag.Long(i64.wrap((try ctx.player_entity(me)).raw)))
    let answer = try ctx.entity_act(try ctx.player_entity(target), String("hurt"), to_bytes(Tag.Compound(with)))
    let name = try ctx.player_name(target)
    if let Tag.Compound(said) = try from_bytes(answer) {
        if let Tag.Byte(1) = said["dead"] { return Text.plain("{name} is dead.") }
    }
    return Text.plain("{name} was struck.")
}
```

### 实体的状态 {#what-an-entity-is}

`entity_body` 有以下键，与该实体无关的键会省略：

| 键 | 内容 |
| --- | --- |
| `number` | 它在数据包中的 ID。 |
| `box` | 它的碰撞箱：先是最低角的 `x`、`y`、`z`，再是最高角的。 |
| `eyes` | 眼睛离脚的高度。 |
| `pose` | 它的姿势，例如 `standing`。 |
| `ticks` | 它存在了多少游戏刻。 |
| `vehicle`、`passengers` | 它骑乘的对象和骑乘它的对象，以 UUID 表示。 |
| `target` | 生物正在追击的目标，以 UUID 表示。 |
| `killer` | 最后伤害它、会被计为击杀者的玩家，以 UUID 表示。 |
| `camera` | 旁观者正以谁的视角观看，以 UUID 表示。 |
| `item`、`hand`、`using`、`used` | 正在使用的物品，使用的手（0 为主手，1 为副手），剩余的游戏刻，对玩家还有已经过的游戏刻。 |
| `last_damage`、`no_damage_ticks` | 上次受到的伤害，以及不超过它的攻击在多少游戏刻内无效。 |
| `attack_ticks` | 玩家上次攻击后经过的游戏刻。数值小时下一次攻击较弱。 |
| `arrows`、`stingers` | 身上插着的箭和蜂刺的数量。 |
| `flags` | 符合的状态列表：`water`、`lava`、`rain`、`snow`、`bubbles`、`climbing`、`gliding`、`swimming`、`sneaking`、`sprinting`、`jumping`、`blocking`、`glowing` 和 `invisible`。 |

### 操作 {#acts}

一个操作由一个词和一个装有所需内容的 NBT 复合标签组成，没有特别说明的键都可以省略。其中，实体用它的句柄表示，类型为 long；`at` 和 `to` 是三个 double 的列表；`pos` 是三个 int 的数组；文本是组件的 NBT。

操作会立即执行，排在本次调用先前为实体排队的更改之后，因此调用接下来读到的内容已包含结果。即使调用随后失败，操作也不会撤销，插件也不会收到相关事件，只有它生成的实体会在调用结束后触发 `"entity_coming"`。如果有其他插件处理 `"entity_damage"`，`hurt` 也会等到那时才执行，以便该插件阻止它。如果有其他插件处理 `"block_break"`，`break_block` 也是如此。复合标签中带有 `after` 时，操作会在调用结束后执行，插件会收到事件。

在事件的处理函数中，服务器正处于一个步骤中间，因此操作会在该步骤结束时执行，返回 `{later:1b}`。`"server_started"`、`"server_stopping"`、`"restart_handoff"` 和 `"player_join"` 是例外：操作在那里会立即执行。在仍可取消的 `"block_break"` 中，如果没有其他插件监听方块破坏，`break_block` 也会立即执行：那个方块先被破坏。原生插件的操作总是等到调用结束后才执行。

以下操作适用于任何实体：

| 操作 | 作用 | 接受 |
| --- | --- | --- |
| `set` | 更改保存的数据。 | `patch`，要合并进去的复合标签；`remove`，先移除的键的列表，因此同时出现在两者中的键会被整个替换。对玩家只能更改物品、位置和能力以外游戏所保存的内容，例如 `Health`、`Fire`、`Air`、`Tags` 和 `data`。将 `lasts` 设为 1 时，`set` 对玩家所做的更改会在重生后保留，行走速度、飞行速度和传送门冷却也会保留。 |
| `attribute` | 更改属性。 | `attribute`，以及以下之一：`base`，一个 double；`reset`；`add`，修饰符的 ID，附带 `amount` 和 `operation`；`remove`，修饰符的 ID。以 `keep` 0 添加的修饰符不会保存。`register` 为实体添加其类型所没有的属性，取该属性自身的默认值。已有的属性会重新开始。将 `resend_health` 设为 1 时，即使没有任何变化，玩家的客户端也会在该刻再收到一次其生命值、饥饿值和经验。 |
| `hurt` | 造成伤害。返回 `hurt` 和 `dead`。 | `amount`；`type`，伤害类型；`by`，攻击者；`direct`，击中它的东西，例如箭；`at`，伤害来自哪里。`final` 是无论有何防护最终扣除的数值。带有 `told` 时，不会运行该插件自己的 `"entity_damage"` 处理程序。 |
| `kill` | 杀死它。有 `quiet` 时不会先受到伤害，因此插件只会得知它的死亡，不会得知任何伤害。 | `type`，以及为 0 或 1 的 `quiet`。 |
| `heal` | 恢复它的生命值。会先用 `"entity_heal"` 询问其他插件，它们可以更改或阻止。 | `amount`、生命值上限 `most`、既不是生物也不是玩家时的当前生命值 `health`，以及 `reason`，不填则为 `plugin`。 |
| `teleport` | 移动不是玩家的实体。会先用 `"entity_moved"` 询问其他插件，它们可以改变目的地或阻止。`entity_teleport` 则不询问直接移动。 | 由三个数组成的 `to`、`world`、`yaw` 和 `pitch`。 |
| `effect`、`remove_effect` | 施加或移除状态效果。返回 `changed`。 | `id`、以游戏刻为单位的 `duration`、`amplifier` 和 `flags`，与 `entity_add_effect` 相同。`remove_effect` 不带 `id` 时移除全部。 带上 `told` 时会先询问其他插件，它们可以阻止：玩家用 `"player_effect_give"`，生物用 `"effect_apply"`。 |
| `air` | 设置它有多少空气。会先用 `"entity_air"` 询问其他插件，它们可以更改或阻止。 | `air`，以游戏刻为单位。 |
| `ride` | 让它骑乘某物或下来。做不到时返回 `conflict`。 | `on`，不带则下来。带 `told` 时，先用 `"entity_mount"` 询问其他插件；若用 `next` 指明随后要骑乘的东西，也会一并询问。玩家下来时再带上 `leaves`。如果 `leaves` 是所骑乘之物的句柄，而同一次调用又移除了它，那么要等其他插件得知之后它才会消失。带 `quiet` 时，没有插件会得知。带 `free` 时，只有没骑乘任何东西的才会骑上去。`goes` 用于下来后马上被传送的玩家。 |
| `state` | 更改它正在做的事。 | `sneaking`、`sprinting`、`gliding`、`swimming`、`jumping`、`glowing`、`invisible` 和闪电的 `visual_only`，取 0 或 1；`no_physics` 让它穿过方块，对玩家只持续到其下一刻；`no_damage_ticks`、`last_damage`、`attack_ticks`、`arrows` 和 `stingers`；`velocity`，以三个数的列表表示的运动，在受击事件中设置时，这次受击的推力会加在它上面；以及[状态词](#states)中的词。 |
| `swing` | 挥动一只手。 | `hand`，以及与 `entity_swing` 相同的 `kind` 和 `duration`。 |
| `raid` | 将袭击者标记为属于一场袭击，或不属于任何袭击。它不会加入任何一波，因此袭击的进度条和袭击者列表保持不变。处于某一波中的袭击者会先退出。当前无法退出时返回 `conflict`。 | `raid`，袭击的编号。没有它时，袭击者不属于任何袭击。 |
| `sight_range` | 让它在这么远的地方也能被看到，但不超出玩家的视野，直到所在区块卸载。没有 `blocks` 时恢复为该类型的距离。 | `blocks`。 |
| `event`、`animate`、`hurt_look` | 向看得到它的人显示实体事件、动画或受伤时的红色晃动。 | `event`、`action` 或 `yaw`。 |
| `by_default` | 在没有插件对玩家显示或隐藏它时，玩家能否看到它，这会随它一起保存。给出 `changed`，即因此开始或不再看到它的玩家的 UUID，按加入顺序排列。 | `on`，0 或 1。 |
| `target`、`attack` | 让生物追击某个对象，或攻击它一次。`attack` 也可让玩家攻击，规则与其本人点击相同，但不限距离。 | `to`。`target` 不带它时，生物放弃目标。 |
| `shoot` | 让会射击或投掷的生物在它的下一回合向某个对象出手。 | `entity`，以及拉弓的力度 `power`，省略时为 1。 |
| `blink` | 让末影人传送。返回 `moved`。 | `entity`，传送到某个对象附近；省略则为 32 格以内的任意位置。 |
| `burst` | 让投掷出的药水或风弹在原地迸裂，之后它就消失了。 | |
| `arrows` | 设置生物或玩家身上插着的箭的数量。有 `told` 时，会先用 `"entity_act"` 询问其他插件；没有时，任何插件都不会得知。 | `count`，以及为 0 或 1 的 `told`。 |
| `hit` | 让箭、投掷物、火球或浮漂击中一个实体，如同它飞撞上去一样。 | `entity`，以及击中的位置 `at`（三个数字），省略时为弹射物所在的位置。 |
| `pull` | 把浮漂钩住的东西拉向抛竿的人。没有钩住东西时会被拒绝。 | |
| `retrieve` | 让抛竿的人收回浮漂。以 `wear` 回答这会让钓鱼竿磨损多少，但鱼竿不会因此磨损。 | `hand`，拿着鱼竿的手，0 为主手，1 为副手，省略时为 0。 |
| `explode` | 让 TNT 矿车立即爆炸。 | `power`，爆炸的强度，省略时为 4。或者 `speed`，单位为每刻方块数，爆炸与矿车自身以该速度撞上东西时相同。 |
| `sleep`, `wake` | 让村民躺到床上，或起床。返回 `slept` 或 `woken`。 | `pos`，床的方块。 |
| `drink` | 让女巫喝下药水。 | `item`。 |
| `swallow`, `ignite_cube` | 让硫磺怪吞下物品，或点燃它带着的方块。返回 `did`。 | `item`，或 `soon`，1 表示短引信。 |
| `disturb` | 让没有对任何人发怒的监守者去查看一个方块。 | `pos`。 |
| `rouse` | 让嘎枝针对一名玩家活动起来，或重新静止。 | `entity`，或不填。 |
| `school` | 让鳕鱼、鲑鱼或热带鱼跟着另一条游，或不再跟随。 | `entity`，或不填。 |
| `walk` | 让生物走到某处。 | `to` 和 `speed`。不带 `to` 时停下。返回 `goes`，即是否有路可走。 |
| `look` | 让生物看向某处。 | `at`，以及 `turn` 和 `tilt`，每刻最多转多少度、头最多倾斜多少度。 |
| `use` | 让它使用手中的物品。 | `do`（`start`、`stop` 或 `finish`）、`hand`，以及剩余时间 `ticks`。 |
| `wear` | 磨损它拿着或穿着的物品，如同使用时那样。 | `amount` 和 `slot`：0 主手、1 副手、2 到 5 从脚到头、6 身体、7 鞍。 |
| `pickup` | 显示它捡起一个物品，物品仍留在原处。 | `entity`（该物品）和 `amount`。 |
| `shear` | 给生物剪毛等，它会掉落应有的物品。 | |
| `zombify` | 把村民变成僵尸村民。返回它的 `uuid`。 | |
| `trades` | 改变村民出售的东西。返回 `added`，它多了几项交易。 | `do` 为 `restock`、只重新计算价格的 `demand`、`add` 或 `levels`；`amount` 是该等级的交易数，或要升的等级数。`make` 让还没有人询问过的村民或流浪商人立即生成所出售的东西，`added` 是这些交易的数量。 |
| `memory` | 让有大脑的生物记住某事，或忘掉它。 | `name`，例如 `minecraft:home`，以及与存档形式相同的 `value`；省略则为忘掉。`ticks` 是记住多久，省略则为永久。 |
| `combat` | 更改玩家或生物在当前战斗中记下的伤害，死亡消息由这些伤害得出。 | `reset`，为 1 时全部忘掉；`entries`，改为保留的伤害；`add`，再加一条。每条的形式与 `get_combat` 相同。 |
| `goals_out` | 在生物加载期间去掉它的目标：某个 `name` 的、占用某项 `controls` 的，或全部。 | `name`，与 `get_goals` 中相同，以及 `controls`：1 移动、2 看向、4 跳跃、8 攻击对象，相加。带 `priority` 时只去掉该优先级的。 |
| `goal` | 在生物的目标中为插件自己运行的目标保留一个位置。当它想运行（`wants`）并占有其控制时，`priority` 数值更大的目标得不到这些控制。 | 插件自选的编号 `id`、`priority`、`controls` 和 `wants`。`gone` 放弃该位置。`firm` 使它运行时别的目标不能拿走它的控制。带 `name` 时它是 Minecraft 自己的目标，例如 `PanicGoal`，由服务器运行，用 `speed`、`interval`、`chance`、`distance`、`up`、`within`、`start`、`stop`、`area`、`radius`、`of` 以及是或否的 `level`、`checks_idle`、`follows_unseen`、`alerts` 和 `must_see` 创建。`of` 列出它寻找的种类，`mobs` 表示全部。 |
| `move` | 立即移动生物，直到被途中的方块挡住。 | `by`，三个 double。 |
| `travel` | 让生物像在自己的刻里那样移动，能穿过水和空气，也能上台阶，速度为它的 `speed`。 | `by`，三个 double：横向、向上和向前。 |
| `jump` | 让生物按其种类的方式从地面跳起，无论它在哪里。 | |
| `run` | 立即执行生物回合中的一个部分，供用 `NoAI` 关闭其 AI 并自行移动它的插件使用，之后再用 `travel`。 | `part`：`navigation`、`moves`、`look`、`jump` 或 `body`。有 `as` 时，`moves` 按 `walking`、`flying`（`tilt` 和 `hovers`）或 `swimming`（`tilt`、`turn`、`in_water`、`out_of_water` 和 `held_up`）执行，`look` 按 `walking` 或 `swimming`（`turn`）执行，而不是按它的种类执行。 |
| `gets_about` | 让生物用不同于其种类的方式寻路，直到它被重新加载。它会放弃当前的路径。 | `way`：`ground`、`flying`、`swimming`、`amphibious` 或 `climbing`。`costs`，寻路时各路径类型的代价，例如 `{walkable: 0.0f}`。 `way` 也可以是 `own`，恢复它这种生物自己的方式。 |
| `path_costs` | 更改各路径类型对生物的代价，直到它被重新加载。 | `costs`，由路径类型（例如 `water_border`）和浮点数组成的 compound。小于 0 时它会避开这些类型。 |

以下操作适用于玩家：

| 操作 | 作用 | 接受 |
| --- | --- | --- |
| `kick` | 断开玩家的连接。 | `reason`。 |
| `say` | 以玩家的名义在聊天中发言，插件会得知，并带有 `by_plugin`。客户端收到的是没有发送者的消息，也从不计入刷屏。有 `told` 时不会询问该插件自己的 `"player_chat"` 处理函数；若没有其他插件监听，会在调用继续之前发出。 | `text`，最多 16,384 个字符；为 0 或 1 的 `told`；以及与它一起使用、和事件中相同的 `shown` 与 `excluded_recipients`。 |
| `unknown_command` | 告知玩家：让其输入的命令不存在或不完整。有 `told` 时不会询问该插件自己的 `"unknown_command"` 处理函数，并会先询问其他插件。 | 不含 `/` 的 `line`；为 0 或 1 的 `told`；以及文本组件 `message`，与 `command_check` 在 `unknown` 中给出的相同。没有它则什么都不说。 |
| `respawn` | 在调用结束后让死亡的玩家重生。要在调用期间完成，先使用 `ask`：它会找出位置，并像 `player_respawn` 那样返回 `world`、`at`、`yaw`、`pitch`、`kind` 和 `missing`；如果必须等到调用结束，则返回 `later`。然后用 `go` 让玩家出现在那里。这样不会询问你自己的 `player_respawn` 处理程序，只会询问其他插件的。 | `ask` 或 `go`。使用 `go` 时还可以有 `world`、`at`、`yaw` 和 `pitch`，让玩家出现在别处。 |
| `respawn_point` | 设置重生位置，或清除它。有 `told` 时，会先用 `"player_spawn_set"` 询问其他插件。 | `pos`、`dimension`、`yaw`、`pitch`、`forced` 和 `told`。 |
| `sleep`、`wake` | 让玩家上床或起床。`sleep` 返回 `slept`。 | `pos`；带 `forced` 时任何时间都能睡。 |
| `sleep_ignored` | 不等该玩家入睡也能度过夜晚。 | `on`。 |
| `open_sign` | 调用结束后，打开玩家所在世界中某个告示牌的编辑界面。 | `pos`；背面时 `front` 为 0。 |
| `camera` | 让旁观者以某个对象的视角观看。 | `to`，不带则恢复自己的视角。 |
| `stat` | 设置一项统计。 | `kind`、`value` 和 `count`。 |
| `cooldown` | 设置物品多久不能使用。 | `group` 和 `ticks`。 |
| `mend` | 用经验修补玩家穿戴的物品。返回剩余的经验 `left`。 | `amount`。 |
| `active` | 对 `player-idle-timeout` 而言，算作玩家做了某事。 | |
| `break_block` | 用玩家手中的物品破坏方块，如同玩家挖掉它。返回 `broke`。有 `told` 时不会询问该插件自己的 `"block_break"` 处理函数；若有其他插件监听，方块会在调用结束时破坏，且没有返回值。有 `holds` 时，掉落物会在调用期间暂时保留：返回值含编号 `held` 和物品 `drops`，直到 `drop_held` 或调用结束才掉落。若方块在调用之后才被破坏，届时会带着事件的 `told` 就掉落物询问该插件的处理函数。 有 `wears`（0 或 1）时，工具的磨损也会保留：返回值以 `wear` 给出附魔生效前的数值，直到 `wear_held`。 | `pos`；为 0 或 1 的 `told`；为 0 或 1 的 `holds`；以及 `freed`，当 `get_break` 给出 `refused` 时，设为 1 可无视手持物品将其破坏。`drops` 和 `xp` 是该插件自己的处理函数对这次破坏的决定，会取代方块原本给出的。 |
| `drop_held` | 让 `break_block` 保留的东西掉落。调用结束时仍被保留的会原样掉落，经验也一样。 | 编号 `held`；若要换成别的，则为与 `"block_break"` 中相同的 `drops` 和 `drop_data`。 |
| `wear_held` | 在该插件自己的处理函数表态之后，为 `break_block` 以 `wears` 破坏的方块磨损工具。监听磨损的其他插件会在调用结束时被询问，届时才磨损。调用结束时仍被保留的磨损会在之后生效。 | 编号 `held`，以及剩余的磨损 `amount`，0 表示没有。 |
| `view_distance` | 设置发送给玩家的区块距离，最多为服务器发送的距离。 | `chunks`，为 0 时与服务器相同。 |
| `simulation_distance` | 设置世界在玩家周围多少区块内进行刻更新，与服务器自身的距离无关。 | `chunks`，2 到 32，为 0 时与服务器相同。 |
| `save` | 立即保存玩家。 | |
| `commands` | 重新向玩家发送命令。 | |
| `show_slots` | 立即告诉玩家的客户端其物品栏槽位中的内容，与 Paper 在插件设置槽位时的做法相同。真正改变的内容会在调用后再发送一次。对不遵循 Paper 的插件不起作用。 | `slots`，int 数组：0 到 40，41 为身体，42 为鞍，-1 为光标。带有 `open` 时由打开的菜单告知，并且不再重复发送。 |
| `hide` | 对玩家隐藏或显示另一名玩家或实体。这会持续到插件离开，或被隐藏者离开或被卸载。在 `by` 中给出名称时，算作该名称的插件所为，你的插件离开后仍然有效。给出 `changed`，即玩家看到的内容是否因此改变。 | `uuid`、`on`，以及可选的 `by`。 |
| `list` | 让某名玩家不出现或出现在该玩家的玩家列表中。 | `uuid` 和 `on`。 |
| `tab_name`、`tab_order` | 设置玩家在玩家列表中的名字或位置。 | `name` 或 `order`。 |
| `display_name` | 设置聊天和其他插件显示该玩家所用的名字，直到其离开；不带 `name` 则恢复本名。 | `name`，以及 `end`，即文本结尾的 `§` 代码。 |
| `tab_text` | 设置玩家列表上方和下方的文本，直到玩家离开，所有插件共用一份。两者中没有给出的那个会被清除，`keep` 为 1 时则保留；给出空的 compound 会将其清除。带有 `again` 时，只有在它恰好被设置过这么多次的情况下才会原样再发送一次。返回 `count`，即它被设置的次数。 | `header` 和 `footer`、`keep` 以及 `again`。 |
| `transfer` | 将玩家转到另一台服务器。 | `host` 和 `port`。 |
| `store_cookie` | 在玩家的客户端存放字节。 | `key` 和 `value`，最多 5120 字节。 |
| `completions` | 更改聊天为玩家补全的内容。 | `action`，0 添加、1 移除、2 设置，以及 `words`。 |
| `add_pack`、`remove_pack` | 提供一个资源包，或移除一个。 | `id`、`url`、`hash`、`required` 和 `prompt`。不带 `id` 时移除全部。 |

以下操作适用于插件用 `player_add` 创建的、[没有客户端](players.md#players-without-a-client)的玩家。对其他玩家返回 `bad_argument`。除 `leave` 外，它们都在调用结束时执行，并与该调用对玩家的其他要求保持先后顺序，因此插件会收到由此产生的事件。

| 操作 | 作用 | 接受 |
| --- | --- | --- |
| `tick` | 玩家的一个 tick，其他玩家的由客户端连接提供：移动、呼吸、进食和受伤。所在区块未加载时，玩家会等待。 | 按住的键：`forward` 和 `sideways`，-1 到 1 的 float，向左大于 0，以及 `jump`，0 或 1。 |
| `place` | 玩家位于其世界中的另一处，或转向另一方向，并继续原来的运动。没有事件。 | `at`，三个 double，以及 `yaw` 和 `pitch`。省略的内容保持不变。 |
| `options` | 客户端会自行说明的内容。玩家保持加载的区块取决于 `view_distance`（设置之前为 2）和服务器自身的视距。更改会触发 `"client_options"`。 | `locale`、`view_distance`、`chat_visibility`：`full`、`system` 或 `hidden`、`chat_colors`、`skin_parts`（每个部位一位）、`main_hand`：`left` 或 `right`、`text_filtering`、`server_listing` 和 `particles`：`all`、`decreased` 或 `minimal`。省略的内容保持不变。 |
| `click` | 一次点击或按键，如同来自玩家的客户端：规则和事件都相同。客户端会对所指的目标依次尝试两只手，然后不带目标再试，直到其中一次起作用。请按此顺序全部请求，第一个起作用之后的会被略去。 | `do`：`use_block`、`use_item`、`use_entity`、`attack`、随之挥手的 `punch`、开始挖掘方块的 `dig`、`stop_digging`、挖掘完成时的 `dug`、松开正在使用的物品（例如弓）的 `release`、`stop_using`、`swap_hands`、`drop`、`drop_all`、`stab`，或 `loaded`，没有它时，最初三秒内其他操作都不起作用。方块用 `pos` 和 `face`，`cursor` 是点击的位置，从方块的角或实体的脚部算起，另有 `entity`，以及 `hand`，1 表示另一只手。 |
| `leave` | 玩家离开并被保存。聊天中不会显示，但 `"player_quit"` 带有该消息。这次调用不再能找到该玩家，事件在下一个 tick 到来。 | |

以下操作只更改玩家客户端显示的内容，直到服务器下次发送真实内容：

| 操作 | 显示 | 接受 |
| --- | --- | --- |
| `show_block`、`show_blocks` | 其他方块。 | `pos` 和 `state`；或 `blocks`，一个 int 数组，依次为每个方块的 `x`、`y`、`z` 和状态。 |
| `show_tile` | 方块实体的其他数据。 | `pos`、`type` 和 `data`。 |
| `show_sign` | 某个不必真实存在的告示牌的编辑界面。玩家写下的内容会以 `"sign_written"` 事件返回。 | `pos`；背面时 `front` 为 0。 |
| `show_crack` | 正在被破坏的方块。 | `pos`；`id`，每个所显示方块各用一个数字；`stage`，0 到 9。 |
| `show_level_event` | 世界事件。 | `pos`、`event` 和 `data`；事件需要歌曲时用 `record`，即那张唱片的物品。 |
| `show_map` | 地图上的内容。 | `map`、`scale`、`locked`，`icons`（每个含 `type`、`x`、`y`、`rotation`，可能有 `name`），以及 `x`、`y`、`width`、`height` 和 `colors`，即图像中变化的部分。 |
| `show_experience` | 其他经验条。 | `progress`、`level` 和 `total`。 |
| `show_health` | 其他生命值和饥饿值，或恢复玩家自己的。 | `health`、`food` 和 `saturation`。 |
| `health_scale` | 把满生命值显示为这么多点，两点为一颗心，持续到玩家离开。 | `scale` 和 `on`。 |
| `compass` | 指南针指向的另一个位置。 | `pos`、`dimension` 和 `yaw`。 |
| `show_effect` | 一个效果，带 `gone` 时则没有效果。 | `entity`、`id`、`amplifier`、`duration` 和 `flags`。 |
| `show_event`、`show_hurt` | 实体事件，或受伤时的晃动。 | `entity`，以及 `event` 或 `yaw`。 |
| `show_sound` | 跟随实体的声音。 | `entity`、`sound`（其 ID），以及可选的 `category`（编号与 `player_sound` 相同）、`volume`、`pitch` 和 `seed`。有 `at`（三个数）时，声音改为留在该位置。 |
| `show_equipment` | 实体手持和穿戴的物品。 | `entity` 和 `slots`，物品的复合标签。 |
| `stop_sound` | 停止声音。 | `sound` 和 `category`。 |
| `game_event` | 游戏事件，例如下雨。 | `event` 和 `param`。 |

`world_act` 有两个执行更改的操作：`explode`，接受 `at`、最大为 128 的 `power`、`fire`、为 0 时不破坏方块的 `breaks`，以及 `source`。没有 `source` 时，被破坏的方块全部掉落；有 `source` 时，由 TNT 或生物的游戏规则决定，并且除非 `hurts_source` 为 1，爆炸不会伤害它。另一个 `save` 像 `save-all flush` 一样保存所有世界，调用返回时文件已经写完。`forget_uuid` 接受一个未打开世界的 `name`，移除 Paper 保存在其文件夹中的 UUID。它还需要 `whole_world`。`put_player` 接受 `player`（一个 UUID）和 `data`（`get_saved` 给出的全部内容），为不在线的玩家保存这些数据。它在该玩家离开时仍未写完的保存之后进行。服务器在该文件中为自身保留的内容（例如尚未归还的物品）保持文件中的原样。玩家在线或正在加入时以 `conflict` 失败，从未来过时以 `not_found` 失败，数据属于其他玩家或登录时无法读取时以 `bad_argument` 失败。它还需要 `player_admin`。

### 查询 {#looks}

名字以 `get_` 开头的操作只查看并返回所找到的内容，在事件的处理函数中也是如此。对原生插件，它们返回 `wrong_phase`。

| 查询 | 返回 | 接受 |
| --- | --- | --- |
| `get_data` | 实体保存的数据。 | `keys`，一个列表，只要其中的键。 |
| `get_state` | [状态词](#states)中它拥有的词。 | `of`，一个词列表。 |
| `get_synced` | `values`，客户端拥有的每个值各一个字节数组：值的 ID，不是默认值时为 1，否则为 0，然后是序列化器的 ID 和值，与 `set_entity_data` 中的写法相同。 | |
| `get_sight_range` | 能从多远看到它，以方块计：`blocks` 是它自身的距离，`reach` 还算上骑在它上面的实体。尚未被追踪时为空。 | |
| `get_path` | 生物正在走的路径，或它会找到的路径：`nodes`，每个点的 `x`、`y`、`z` 组成的整数数组；`next`，它正走向的点；`reached`，能否到达终点。没有时为空。 | `to`，以及距离多少方块即算到达的 `reach`。 |
| `get_goals` | `goals`，生物的每个目标各一个 compound：`name`，插件自己的则为 `id`，以及 `priority`、`controls` 和 `running`。`targets` 表示它是否选择生物的攻击对象。与它们并列的 `chooses` 表示目标是否在下一个 tick 开始和停止，每隔一个 tick 如此。 | |
| `get_dig` | 对嗅探兽：`can`，它能否在所在处挖掘；或 `at`，它可以挖掘的一个方块，每次不同，找不到时不出现。 | `finds`，为 1 时给出 `at`。 |
| `get_memory` | `value`，生物的大脑以该名称记住的内容，没有时不出现。 | `name`。 |
| `get_combat` | 玩家或生物当前的战斗。`entries` 是它受到的伤害，最早的在先：`type`，伤害类型，`cause` 和 `direct`，造成者和直接击中它的东西的 UUID，`amount`，`distance`，当时已下落的距离，以及 `fall`，从什么上落下：`generic`、`ladder`、`vines`、`weeping_vines`、`twisting_vines`、`scaffolding`、`other_climbable` 或 `water`。`significant` 是其中最严重的一次摔落的位置，`hurting` 和 `fighting` 是战斗是否仍在继续以及是否有对手，`duration` 是持续的游戏刻数，`last` 是最后一次受伤时它存在的时间，`falling` 是现在会从什么上落下。 | `message`，加上它时还会返回现在死亡时的 `message`。 |
| `get_reward` | `experience`，生物此刻会掉落的经验。其中一部分每次随机决定。 | |
| `get_hangs` | 1；若这样更改后画或物品展示框会掉落则为 0。 | 展示框用 `Facing`，画用 `facing` 或 `variant`，与各自保存的写法相同。 |
| `get_viewers` | `viewers`，客户端中有它的玩家的 UUID，以及 `by_default`。 | |
| `get_guards` | `guards`，各种防护会从某次伤害中减去多少。 | `type` 和 `amount`。 |
| `get_sees` | 1；插件对玩家隐藏了它时为 0。 | `uuid`。 |
| `get_client` | 服务器所知的玩家客户端信息，例如 `brand`、`address`、`input` 和 `idle_ms`。客户端已有周围的世界时，`loaded` 为 1。由插件创建、没有客户端的玩家带有值为 1 的 `made`。插件给玩家另起名字期间，还会有 `display_name` 和 `display_end`；`only` 为 `display_name` 时只返回这两项。`header` 和 `footer` 是玩家列表的文本，`tab_count` 是它们被设置的次数；`only` 为 `tab_text` 时只返回这些。 | `only`. |
| `get_respawn` | 玩家的床或重生锚会让其在哪里重生：`dimension`、`at`、`yaw` 和 `pitch`。 | |
| `get_break` | 会阻止玩家破坏方块的原因，仅在成立时出现，值为 1：`refused` 表示创造模式下手持的物品（例如剑）无法破坏，`stays` 表示只有游戏管理员可以破坏，`barred` 表示受其当前游戏模式限制。 有 `xp` 时，还会给出方块会掉落多少经验 `xp`：仅当没有任何阻碍、方块可能给出经验且服务器没有处于某一步的中途时，通过试破坏得出。 有 `drops` 时，如果在 `"block_break"` 中玩家手持的物品已经改变（例如工具在该事件中破坏其他方块时已耗尽），还会给出该事件的方块现在会掉落的物品 `drops`。 | `pos`，以及为 0 或 1 的 `xp` 和 `drops`。 |
| `get_stat`、`get_cooldown` | `count` 或 `ticks`。 | `kind` 和 `value`，或 `group`。 |

对于世界，使用 `world_act`：

| 查询 | 返回 | 接受 |
| --- | --- | --- |
| `get_ray` | 一条线最先碰到的方块：`at`、`block` 和 `face`。 | `from`；`to`；`solid`，1 表示只看阻挡移动的方块；`fluids`，1 表示液体源，2 表示任何液体。 |
| `get_near` | `entities`，一个区域内所有对象的句柄；`boxes`，每个对象六个 double。 | `box`，六个 double。 |
| `get_structure` | 最近结构的 ID `found` 及其位置 `at`，或没有。 | `pos`；`of`，结构 ID 列表；`radius`，向外查找多少个放置网格，省略时为 100；`unexplored`，为 1 时只找还没有探险家地图指向过的。 |
| `get_biome` | 最近生物群系的 ID `found` 及其位置 `at`，或没有。 | `pos`；`of`，生物群系 ID 列表；`radius`，以方块计；查找的步长 `across` 和 `up`，省略时为 32 和 64。 |
| `get_biome` 加 `natural` | 世界自身的生成器给出的结果，与区块中的内容无关：`found`，`biome` 时为某处生物群系的 ID，`all` 时为它能生成的全部生物群系的列表；或 `climate`，某处的温度、湿度、大陆性、侵蚀度、深度和怪异度，以万分之一计。`block` 时为不加载区块时某个方块的情况：生物群系 `found`，具有该生物群系的四格单元的起点 `at`，`temperature` 和 `downfall`，以及天空光照 `light`。 | `natural`，为 `biome`、`all`、`climate` 或 `block` 之一；`pos`，用于指定位置；`block` 时还可用 `of`，含一个生物群系 ID 的列表，用于取得该生物群系的气候。 |
| `get_poi` | 周围兴趣点的类型 `found` 及各自的位置 `at`。 | `pos`；`of`，类型 ID 列表；`radius`，以方块计，最多 4096；`taken`，0 表示还有空位的，1 表示已被占用的。 |
| `get_attributes` | `attributes`，某类实体初始拥有的属性，各带其基础值。 | `of`，类型的 ID。 |
| `get_burn` | 物品作为燃料燃烧的 `ticks`，不能燃烧时为 0。高炉和烟熏炉会更快耗尽它。 | 物品 `item`。 |
| `get_left` | 实体离开世界时的样子：它保存的 `data`、它的 `box`、眼睛高度 `eyes`，以及它存在了多少 `ticks`。没有保留的则为空：服务器只保留插件询问过的最近几千个，而且只在有遵循 Paper 的插件运行时保留。 | 它当时的句柄 `entity`。 |
| `get_synced_type` | `values`，某类生物刚生成时客户端拥有的值，写法与 `get_synced` 相同。 | `of`，类型的 ID。 |
| `get_path_type` | 某处对行走的生物来说是什么，`type`：Minecraft 所用名称的小写，如 `walkable`。 | `pos`。 |
| `get_saved` | 玩家保存的 `data`、一项统计的 `count`，或其首次到来、上一次离开、上次登录和上次出现的时间。玩家不必在线。`stored` 为 1 时，即使玩家在线，`data` 也是其文件中的内容（包括仍在写入的保存），而不是玩家当前的状态。 | `uuid`，以及 `kind` 和 `value`，或 `times`。 |
| `get_player_entity` | 玩家的 `entity`。与 `player_entity` 不同，它对已死亡但尚未重生的玩家也有答复，其属性和数据仍可读取。 | `player`。 |

### 状态词 {#states}

操作 `state` 更改这些词，查询 `get_state` 读取它们。除了 `aware`, `burns_in_day`, `goes_in_peaceful`, `most_air`, `freeze_locked`, `friction`, `ticks_itself`, `stays_invisible` 之外，它们不会被保存。这些词一旦被更改，实体就会以 Paper 使用的名称（例如 `Bukkit.Aware`）将其保存。实体没有的词会被忽略，查询也不会返回它。重生的玩家会保留 `most_air`, `freeze_locked`, `collides`, `most_no_damage_ticks`, `affects_spawning`, `flying_fall_damage`, `stays_invisible`。

是或否为 1 或 0。另一个实体在操作中是它的句柄，没有则为 0；在查询中是它的 UUID，没有时查询会省略这个词。

| 适用于 | 词 |
| --- | --- |
| 玩家 | `ticks`，玩家在此的时间。`exp_ticks`，多久之后才能再次捡起经验。`affects_spawning`，设为 0 时不会因他们而生成任何东西。`flying_fall_damage`，设为 1 时即使能飞行也会受到摔落伤害，插件设置之前为 -1。`floating_ticks`，在空中悬停的时间，过久会被断开。`full_regen_every`，饱食时两次恢复之间的刻数，通常为 10；`regen_every`，未完全饱食时的间隔，通常为 80；`starve_every`，饥饿再次造成伤害之前的刻数，通常为 80。`hurt_yaw`，最近一次受击来自哪个方向，以偏离其面向的角度表示。只读：`view_chunks`，由 `view_distance` 设置的值；以及 `simulation_chunks`，由 `simulation_distance` 设置的值。 `sent_chunks` 同样只读，是其客户端拥有的区块，每个表示为 `z << 32 \| (x & 0xffffffff)`。 |
| 玩家、生物、盔甲架 | `most_air`，它能屏息多少游戏刻。`collides`，为 0 时其他实体不会推动它，弹射物也会穿过它。`most_no_damage_ticks`，受击后 `no_damage_ticks` 的起始值，通常为 20。`pose_locked` 和 `freeze_locked`，为 1 时保持它的姿势或冰冻程度不变。`stays_invisible`，在用 `invisible` 使其隐形后，为 1 时无论效果和游戏模式如何都保持隐形。只写：`stance`，姿势的编号。`exempt`，对其 `collides` 相反的实体的 UUID 列表。只读：`slots`，它现在能使用的装备槽位之和：主手 1、副手 2、脚 4、腿 8、胸 16、头 32、身体 64、鞍 128。 |
| 除玩家外的所有实体 | `ticks`，它存在的时间。`saved`，为 0 时不随世界保存。`no_physics`，为 1 时可穿过方块。`incendiary`，它的爆炸是否留下火，在插件设置之前不出现。`blast_power`，火球或凋灵之首的爆炸有多强，在插件设置之前不出现。`shot_from`，射出它的发射器的位置，三个数的 int array。 `size`，它的宽和高，两个 float，在决定其大小的东西改变之前有效；空列表恢复平常的大小。只能查看：`controller`，谁在驾驭它；`can_be_shot`，弹射物能否击中它；`lets_through`，火球是否仍会穿过它。`ticks_itself`，为 0 时服务器不会对它执行刻，它会保持原样，直到插件更改它。`step_height`，它一步能上多高，而活物的则由属性决定。 `friction`，为 0 时空气和地面都不会使它减速，为 1 时总会减速，为 -1 时按其种类而定。物品只保持水平速度，矿车不受其影响。`needs_sync`，设为1则在本刻内告知客户端它如何移动。只能查看：`was_at`，它上一刻开始时所在的位置，三个double；`collided`，它当时撞到了什么，相加：墙为1，上方或下方的东西为2，地面为4。同样只能查看：`depths`，它在水中和熔岩中的深度，两个double；`was_in_snow`，它在上一刻是否在细雪中。 |
| 生物 | 只能查看：`seats`，骑乘者在它转身之前所在的位置，每个是三个 double 的列表。`moves_to`，它沿直线去的地方和速度，四个 double，空列表则停下。`operation`，0 为等待，1 为正在前往，2 为横向移动，3 为跳上方块。`behaviors`，它的大脑是否有事可做，0 则全部去掉。只能更改：`behaving`，0 结束它的大脑正在做的事，下次思考时重新开始；`path_next`，它接下来走向所在路径的哪个节点；`strafes`，向前和向侧面走多少，两个 float；`jumps`，1 让它跳。只能查看：`moves` 和 `looks`，它是否正沿直线前进、是否看向某处；`looks_to`，看向哪里。 |
| 生物、盔甲架 | `arrow_ticks` 和 `stinger_ticks`，下一支脱落前的时间。`body_yaw` 和 `head_yaw`，身体和头部的朝向。`uses_portals`，为 0 时不进入传送门。`riptiding`，是否像激流那样旋转，玩家也有。`forwards`、`sideways` 和 `upwards`，它的行进方向，以及 `speed`，它朝那里走得多快。`travels`，为 0 时它会定方向但不会自行移动，供用 `travel` 移动它的插件使用。`hurt_ticks`，它还会显得受伤多久。`steps_heard`，为 0 时脚步无声。只能更改：`step_sound`，脚步的声音。只读：`steps`，它走了多少无声的步子。 `fire_immune` 和 `fall_immune`，火焰和摔落是否对它无效。 `jumps_itself`，为 0 时它本该跳跃时不会离开地面，供用 `jump` 让它跳跃的插件使用；只读的 `jumps_tried` 是它本该跳跃的次数。`eyes_in_water` 和 `dismounts_underwater`，它的眼睛是否算在水下，以及骑乘者在水下是否必须下来：1、0，或 -1 表示照常。只能更改：`shown_as`，此后开始看到它的玩家把它当作的类型，空文本表示它自己的类型。 生成时数据中带有 `CalciteShownAs` 的实体从一开始就是这样。只能查看：`swims_from`，流体要多深它才会游泳而不是行走，一个double；生物还有`head_turn`，头部相对身体能转动的角度。 |
| 生物 | `aware`，为 0 时它不会自行做任何事，但仍会下落，也能被推动。`turns_body`、`moves_itself` 和 `looks_itself` 为 0 时，身体如何转动、如何移动以及看向哪里交给插件，由它用 `run` 执行。`aggressive`，它是否摆出攻击姿态。`idle_ticks`，附近没有玩家的时间，足够长后可以消失。`burns_in_day`，日光是否会点燃它。`raid_ticks_outside`，它离开袭击的时间。只读：`stays_in_peaceful`；`sunlight`，假如它会被阳光点燃，每刻被点燃的几率。`eye_light` 也只读，它眼睛所在处的亮度，从 0 到 1，少数种类始终为 1。`floats`、`opens_doors` 和 `passes_doors`，它的路径是否经过水、关着的门和开着的门。`path_reach`，至少在多远范围内为它寻找路径（方块数），大于其跟随范围时有效。只能更改：`ambient_sound`、`hurt_sound` 和 `death_sound`，用来代替它自己声音的声音 ID，空文本则无声。 `goes_in_peaceful`，和平难度下是否离开世界，-1 表示按其类型。 只能更改的 `synced` 是一个值列表，写法与 `get_synced` 相同，用于该种类自己的 8 号及以后的值，生命值除外，指向其他内容的值（如变种或物品）也除外。 |
| 马及同类 | `rearing`。`most_temper`，脾气的上限，100，羊驼为 30。 |
| 羊驼 | `caravan_head` 和 `caravan_tail`，它跟随谁，谁跟随它。 |
| 猪、炽足兽 | `boost_ticks`，加速持续多久；`boosted_ticks`，已经过去多少。炽足兽还有 `shivering`。 |
| 狼 | `interested`，它是否歪着头。只读：`wet`。 |
| 狐狸 | `interested`、`pouncing`、`faceplanted` 和 `defending`。 |
| 猫 | `lying` 和 `head_up`。 |
| 骆驼、骆驼尸壳 | `sitting`，1 立即坐下，0 立即站起。 |
| 狼、猫、鹦鹉、鹦鹉螺 | `tame`，不论主人是谁。没有主人时不会保存。 |
| 熊猫 | `sitting`、`on_back`、`rolling` 和 `sneezing`。`unhappy`、`sneeze` 和 `eating`，以游戏刻计。只读：`thunder`，它是否害怕雷暴。 |
| 村民、流浪商人 | `unhappy`，它摇头多少游戏刻。 |
| 悦灵 | `dancing` 和 `can_duplicate`。`keeps_dancing`，为 1 时没有唱片机也继续跳舞。`jukebox`，它随之跳舞的唱片机的位置，三个 int 的数组。 |
| 可以剪的生物 | 只读：`shearable`，现在是否有东西可剪。 |
| 史莱姆、岩浆怪、硫磺怪 | `wanders`，为 0 时没有攻击对象就留在原处。 |
| 流浪商人 | `drinks_potions` 和 `drinks_milk`，为 0 时不喝它们。 |
| 犰狳 | `pose`：0 平静，1 正在蜷缩，2 受惊，3 正在展开。 |
| 嗅探兽 | `pose`：0 平静，1 开心，2 闻气味，3 嗅探，4 搜寻，5 挖掘，6 起身。 |
| 铜傀儡 | `pose`：0 平静，1 取物品，2 没有找到，3 放物品，4 没有放下。 |
| 美西螈 | `playing_dead`。 |
| 蝙蝠 | `flies_to`，三个 int 的数组。 |
| 蜜蜂 | `rolling`；以及 `sting_ticks`，蜇刺后经过的时间。 `keeps_rolling`，1 或 0 表示让它翻滚或不翻滚，-1 表示由蜜蜂自己决定。 |
| 硫磺怪 | 仅供查看：`can_explode`，是否带着会爆炸且尚未点燃的东西。 |
| 幻翼 | 仅供查看：`came_for`，它自行前来寻找的玩家的 UUID。 |
| 鳕鱼、鲑鱼、热带鱼 | 仅供查看：`school_size` 和 `school_most`，鱼群的数量和上限，以及 `school_leader`，它跟着谁游。 |
| 骆驼 | `dashing`。 |
| 海豚 | `treasure`，三个 int 的数组。 |
| 青蛙 | `tongue_target`，舌头的目标。 |
| 鹦鹉 | 只读：`ride_ticks`，它离开肩膀的时间。 |
| 北极熊 | `standing`。 |
| 海龟 | `laying`。只读：`going_home`。 |
| 嘎枝 | `active`。 |
| 苦力怕 | `swell`，离爆炸有多近：0 尚未开始，30 即将爆炸。`igniter`，点燃它的实体的 UUID，与存档中的格式相同。 |
| 末影人 | `screaming` 和 `stared_at`。 |
| 恶魂、恼鬼 | `charging`。 |
| 守卫者 | `moving`；以及 `beam_target`，光束的目标。 `beam_ticks`，光束离造成伤害的进度，从 -10 到 80，远古守卫者到 60。 |
| 猪灵 | `charging_crossbow` 和 `dancing`。`barter_items` 和 `loved_items`，除游戏自带的以外它愿意以物易物和想要的物品的 ID 列表，随它一起保存。只写：`dance_ticks`，从现在起跳舞的时间。 |
| 僵尸 | `drowning`，它是否在变成溺尸时颤抖。 |
| 袭击者 | `celebrating`。 |
| 唤魔者、幻术师 | `spell`：0 无，1 恼鬼，2 尖牙，3 wololo，4 消失，5 失明。唤魔者还有 `wololo`，它想染红的绵羊。 |
| 女巫 | `drinking`；以及 `using_ticks`，喝完药水前的时间。 |
| 凋灵 | `head_0`、`head_1` 和 `head_2`，每个头的目标，中间的在先。`boss_bar`，它的 Boss 栏的复合标签，形式与世界的 `raids` 中的相同，也可用 `add` 和 `remove`。 只能查看：`head_turns`，两侧的头朝向哪里，然后是向下多少，四个 float。 |
| 末影龙 | `podium`，它盘旋并降落的方块，三个数的 int array，没有插件更改时为 0, 0, 0。只读：`parts`，身体各部分的列表，每个有 `id`、`uuid`、`pos`、`width`、`height` 和 `gone`。 |
| 盔甲架 | `moves`，为 0 时停在原处。`ticks_itself`，为 0 时它不会发生任何变化。 |
| 物品 | `mob_pickup`，为 0 时生物不能捡起它。 |
| 下落的方块 | `expires`，为 0 时可以一直下落。 |
| 方块、物品和文本展示实体 | `start_interpolation`，开始移动前的刻数，不会保存。只能读取：要更改它，请使用数据中的 `start_interpolation`。 |
| 矿车 | `damage`，离损坏有多近。`max_speed`，以方块每游戏刻计。`slows_empty`，无人乘坐时是否减速。`in_air` 和 `derailed`，三个 double，在空中和脱离铁轨时每游戏刻与速度相乘。 |
| 船 | 只读：`status`：0 在水面，1 在水下，2 在流动的水下，3 在陆地，4 在空中。 |
| 浮漂 | `hooked`，它钩住了谁。`wait_ticks`，鱼到来前的时间；`bite_ticks`，咬钩前的时间。`least_wait`、`most_wait`、`least_bite` 和 `most_bite`，它们的取值范围。`least_angle` 和 `most_angle`，鱼来的方向。`lures`、`sky` 和 `rain`，为 0 时不计饵钓、天空被遮挡和下雨对等待时间的影响。只读：`hook_state`，0 飞行中，1 已钩住，2 浮动；以及 `bites` 和 `open_water`，还有 `angler`，抛出它的人的 UUID。 `most_distance`，它离抛竿的人最远可以有多少格，通常为 32。 |
| 烟花火箭 | `attached`，它拉着谁。 |
| 闪电 | `visual_only`；`flashes`，剩余次数；`bolt_ticks`，这一次持续多久；`cause`，召来它的玩家。 |
| 末影之眼 | `eye_ticks`，它飞行的时间。`drops_item`，是否掉落为物品。`target_at`，三个 double，它飞往的位置。 |
| 三叉戟 | `loyalty` 和 `glint`。 |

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
