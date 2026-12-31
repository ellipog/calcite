---
title: 移植 NeoForge 或 Forge 模组
description: NeoForge 和 Forge 的事件、注册表与 capability 在 Calcite 插件 API 中的对应功能，以及如何换算流体和能量单位。
---

# 移植 NeoForge 或 Forge 模组

请先阅读[移植 Fabric 模组](porting-fabric.md)。如何选择插件类型、网络通信、mixin 以及没有对应功能的内容，在这里都一样。本页列出不同的名称，以及三种加载器的[存储](#items-fluids-and-energy)。名称以 Minecraft 26.4 的版本为准。

[扫描工具](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx)会列出模组使用的 NeoForge 或 Forge 类及其在 Calcite 中对应的功能。

## 事件 {#events}

取消事件的处理函数要改写为调用 `Event.cancel`，前提是该[事件](events.md)可以取消。Forge 的名称不同时，写在括号中。

| NeoForge (Forge) | Calcite |
| --- | --- |
| `ServerStartedEvent`、`ServerStoppingEvent` | `"server_started"`、`"server_stopping"` |
| `ServerTickEvent` (`TickEvent.ServerTickEvent`) | `"tick_start"`、`"tick_end"` 或 [`@every`](tasks-and-messages.md#tasks) |
| `PlayerLoggedInEvent`、`PlayerLoggedOutEvent` | `"player_join"`、`"player_quit"` |
| `PlayerRespawnEvent`、`PlayerChangedDimensionEvent` | `"player_respawn"`、`"player_change_world"` |
| `ServerChatEvent` | `"player_chat"`，不能更改消息 |
| `RightClickBlock`、`RightClickItem`、`EntityInteract` (`EntityInteractSpecific`) | `"player_interact_block"`、`"player_use_item"`、`"player_interact_entity"` |
| `LeftClickBlock`、`AttackEntityEvent` | `"player_attack_block"`（仅在点击开始时触发）和 `"player_attack_entity"` |
| `EntityPlaceEvent` | `"block_place"`，仅限玩家 |
| `BreakBlockEvent` (`BlockEvent.BreakEvent`) | `"player_break_check"`，需要 `protect_mining` |
| `BlockDropsEvent` (`setExpToDrop`) | `"block_break"` 中的 `drops` 和 `xp`，仅限玩家。若不想掉落任何东西，请将其清空：取消事件会撤销破坏。如果某一类已有部分生成，例如箱子里的物品，就无法再更改。 |
| `LivingIncomingDamageEvent` (`LivingAttackEvent`、`LivingHurtEvent`) | `"entity_damage"`，在盾牌和盔甲生效之前触发，因此无法从 `amount` 判断这次攻击是否致命。目标忽略的攻击不会触发它。 |
| `LivingDeathEvent`、`LivingDropsEvent` | `"entity_death"`、`"player_death"` 及其 `drops`。要阻止死亡，请取消 `"entity_damage"`。 |
| `EntityJoinLevelEvent` | `"entity_spawn"`，但不包括随区块加载的实体 |
| `RegisterCommandsEvent` | [`@command`](commands-and-permissions.md) |

## 内容与数据 {#content-and-data}

| NeoForge (Forge) | Calcite |
| --- | --- |
| `DeferredRegister` | [`@block`、`@item`、`@entity` 和 `@fluid`](registries.md#example)，或 `registry_register` |
| `AttachmentType` (`AttachCapabilitiesEvent`) | [`@save` 和 `@session`](data-and-config.md) |
| 自定义的 capability | [服务](services.md) |
| `ModConfigSpec` (`ForgeConfigSpec`) | [`@config`](data-and-config.md#config) |
| 全局战利品修改器 | 用 [`loot_table_add`](registries.md#loot-tables) 追加池，用 [`"loot"` 提供者](providers.md#loot)处理其支持的战利品表，或使用上面的 `drops` |
| 生物群系修改器 | 自定义生物用 [`spawns`](entities.md#spawning-by-itself)。其他更改请在 `data/` 中提供完整的生物群系文件。 |
| Data map | 无，但 `Flammable` 对应你自己方块的 `ignite` 和 `burn` 键 |
| `RegisterPayloadHandlersEvent` (`SimpleChannel`) | [`channel_register`](raw-packets.md#custom-payload-channels) |

## 物品、流体和能量 {#items-fluids-and-energy}

在 [live 实例](live-instance.md#containers-and-stacks)中，可以用 `calcite.transfer` 访问其他插件的存储：

| Fabric | NeoForge | Forge | Calcite |
| --- | --- | --- | --- |
| `Storage<ItemVariant>` | `ResourceHandler<ItemResource>` | `IItemHandler` | `ItemStorage` |
| `Storage<FluidVariant>` | `ResourceHandler<FluidResource>` | `IFluidHandler` | `FluidStorage` |
| Team Reborn 的 `EnergyStorage` | `EnergyHandler` | `IEnergyStorage` | `EnergyStorage` |
| `SlottedStorage` | `index` | `slot` | `slot(n)` |
| `ContainerItemContext` | `ItemAccess` | 物品堆的 capability | `HeldItems`、`HeldFluids`、`HeldEnergy` |
| `Transaction` | `Transaction` | `simulate` | `simulate`、`move_to` |
| `EntityApiLookup` | `EntityCapability` | 实体的 capability | 无 |

- 不会回滚任何操作。`move_to` 会先在两端试探，并把剩余的放回去。`unconfirmed` 中的量可能已经到达，不要再次移动。
- 每次调用都返回已移动的量。Forge 的 `insertItem` 返回的是放不下的部分。
- `HeldItems`、`HeldFluids` 和 `HeldEnergy` 只更改自己的 `stack`。请随后立即把它放回原来的槽位，否则移动的资源会丢失或翻倍。
- 对原版的箱子、熔炉等容器，`ItemStorage` 会返回 `not_found`。请对它们使用 `live_container`、`live_container_read` 和 `live_container_set`。
- 若要提供自己的存储，请在定义中设置 [`storage: 1b`](live-instance.md#containers-and-stacks)。方块需响应 `storage_read` 和 `storage_move`，物品需响应 `item_storage_read` 和 `item_storage_move`。

### 单位 {#units}

| | Fabric | NeoForge、Forge | Calcite |
| --- | --- | --- | --- |
| 桶 | 81000 droplet | 1000 mB | 81000 droplet |
| 能量 | 1 E | 1 FE | 1 |
| 数量类型 | `long` | 移动用 `int`，NeoForge 读取用 `long` | `i64` |

1 mB 等于 81 droplet。Fabric 的数量保持不变。请将以 mB 表示的容量、配方用量和速率乘以 81，始终以 droplet 保存，只在显示 mB 或发送给客户端模组时才做除法。以 mB 计数的储罐会因取整而损失流体：原版的一瓶是 27000 droplet，换算成 mB 不是整数。
