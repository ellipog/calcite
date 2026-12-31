---
title: 移植 Fabric 模组
description: Fabric API 的事件、注册表、网络通信和存储功能在 Calcite 插件 API 中分别对应什么，哪些功能没有对应项。
---

# 移植 Fabric 模组

Calcite 无法加载 Fabric 模组。Calcite 并非用 Java 编写，因此没有可供模组调用或 mixin 修改的类。移植模组时，需要把服务端部分重写为 Calx 插件。大部分数据包文件可以沿用。如果插件使用相同的通信协议，玩家也可以继续使用原来的 Fabric 客户端模组。

如果你熟悉 Fabric API，想在 Calcite 中找到对应的功能，可以参考本页。这里的 Fabric 名称取自 Minecraft 26.4.1 对应的 Fabric API。动手前，先构建[你的第一个插件](first-plugin.md)。移植时会用到原模组的代码，所以也要查看模组的许可证。

[Fabric 扫描工具](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) 会列出模组使用的 Fabric API 调用及其在 Calcite 中对应的功能。

## 选择插件类型 {#pick-the-kind-of-plugin}

| 模组的功能 | 插件类型 |
| --- | --- |
| 响应事件、添加命令，或添加物品和简单的方块 | 普通插件。原版客户端可以进入服务器，插件也可以构建为 [WebAssembly](wasm.md)。 |
| 有机器、网络、载具或自带槽位的菜单 | 带有 [live 实例](live-instance.md)的插件。live 实例会保留内存中的状态，对世界的更改立即生效。只有原生插件才能使用，且需要 `live` 能力。 |
| 需要配套的客户端模组 | 两种都可以，但需要 `modded_clients` 能力。见[网络通信](#networking)。 |

普通插件在调用之间不会在内存中保留任何内容，因此 Java 代码中的静态字段或映射表要改用[已保存记录或会话记录](data-and-config.md)。处理函数所做的更改在返回时生效。处理函数如果失败，就不会更改任何东西。

## 移植示例 {#a-small-port}

这段 Fabric 代码统计每名玩家破坏的方块数：

```java
static final AttachmentType<Integer> MINED = AttachmentRegistry.createPersistent(
    Identifier.fromNamespaceAndPath("miner", "mined"), Codec.INT);

public void onInitialize() {
    PlayerBlockBreakEvents.AFTER.register((level, player, pos, state, blockEntity) ->
        player.setAttached(MINED, player.getAttachedOrElse(MINED, 0) + 1));
}
```

在 Calcite 中，附件对应 `@save` 记录，回调对应 `@on` 处理函数：

```calx
import calcite.{AbiError, EVENT_FLAG_CANCELLED, RegionCtx}
import calcite.attrs.{Owner, Priority, on, plugin, save}
import calcite.kit.{Event}

@plugin(id: "miner", name: "Miner", version: "0.1.0")
pub struct Miner {
    mined: Mined
    count: Count
}

@save(per: Owner.Player)
pub struct Mined {
    pub blocks: i32 = 0
}

@on("block_break", priority: Priority.Observe)
pub fn count(ctx: RegionCtx, e: Event) ! AbiError {
    if (try ctx.event_flags()) & EVENT_FLAG_CANCELLED != 0 { return }
    let player = e.player("player") else return
    var mined = try Mined.of(ctx, player)
    mined.blocks += 1
    try mined.put(ctx, player)
}
```

在 `plugin.toml` 中申请 `events` 和 `persistence` 能力。`Observe` 处理函数在其他处理函数都运行完之后才运行，因此能看到是否有处理函数取消了这次破坏操作。此时方块通常还在原处。

玩家死亡后，已保存的记录仍会保留。Fabric 则会在玩家死亡时重置附件，除非创建附件时调用了 `copyOnDeath()`。

## 事件 {#events}

Fabric 中返回 `false` 或 `InteractionResult.FAIL` 的回调，要改写为调用 `Event.cancel` 的处理函数。与 Fabric 的回调机制不同，Calcite 仍会把已取消的[事件](events.md)传给后面的处理函数。

| Fabric API | Calcite |
| --- | --- |
| `ServerLifecycleEvents.SERVER_STARTED`、`SERVER_STOPPING` | `"server_started"`、`"server_stopping"` |
| `ServerLifecycleEvents.END_DATA_PACK_RELOAD` | `"datapack_reload"`，仅在重载成功时触发 |
| `ServerTickEvents.START_SERVER_TICK`、`END_SERVER_TICK` | `"tick_start"`、`"tick_end"`。要每隔几刻执行一次任务，请用 [`@every`](tasks-and-messages.md#tasks)。 |
| `ServerPlayConnectionEvents.JOIN`、`DISCONNECT` | `"player_join"`、`"player_quit"` |
| `ServerPlayerEvents.AFTER_RESPAWN` | `"player_respawn"`，在通知客户端前触发，此时仍可更改重生位置 |
| `ServerMessageEvents.ALLOW_CHAT_MESSAGE` | `"player_chat"` |
| `UseBlockCallback`、`UseItemCallback`、`UseEntityCallback` | `"player_interact_block"`、`"player_use_item"`、`"player_interact_entity"` |
| `AttackBlockCallback`、`AttackEntityCallback` | `"player_attack_block"`、`"player_attack_entity"` |
| `PlayerBlockBreakEvents.BEFORE` | 要阻止破坏方块，请取消 `"player_break_check"`。这需要 `protect_mining`。使用 `"block_break"` 修改掉落物和经验值。 |
| `PlayerBlockBreakEvents.AFTER` | `"block_break"`，其中 `AFTER` 对应 `Observe` 处理函数。如果需要等方块消失后再处理，请用 `"block_break_committed"`，需要 `action_audit` 能力。 |
| `ServerLivingEntityEvents.ALLOW_DAMAGE` | `"entity_damage"`，还可以更改伤害值 |
| `ServerLivingEntityEvents.AFTER_DEATH` | 生物用 `"entity_death"`，玩家用 `"player_death"` |
| `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` | `"player_change_world"` |
| `ServerMobEffectEvents.ALLOW_ADD` | `"effect_apply"`，仅适用于消耗物品、喷溅药水、区域效果云和药箭施加的效果 |
| `ServerChunkEvents.CHUNK_LOAD`、`CHUNK_UNLOAD` | `"chunk_load"` （可通过 `generated` 字段判断是否对应 `CHUNK_GENERATE`）和 `"chunk_unload"` |
| `ServerEntityEvents.EQUIPMENT_CHANGE` | `"player_equipment_changed"`，仅适用于玩家 |

`ServerEntityEvents.ENTITY_LOAD` 没有完全对应的事件。新实体生成时会触发 `"entity_spawn"`，实体随区块一起加载时则不会触发。

## 内容和数据 {#content-and-data}

| Fabric | Calcite |
| --- | --- |
| 用 `Registry.register` 注册方块、物品、实体类型和流体 | [`@block`、`@item`、`@entity` 和 `@fluid`](registries.md#example)，其他键和注册表用 `registry_register` |
| 重写 `Block`、`Item` 或 `Entity` 的方法 | 用 `template` 或 `base` 沿用原版行为，用[回调](registries.md#callbacks)实现自定义行为 |
| `FlammableBlockRegistry` | 方块的 `ignite` 和 `burn` 键 (仅限自定义方块) |
| `data/` 中的配方、标签、进度和战利品表 | 将相同的文件放在[插件的 `data/`](registries.md#in-a-data-pack) 中 |
| 在代码中添加的配方 | [`recipe_register`](registries.md#recipes) |
| 更改原版配方 | [`data/`, `pack.mcmeta`](registries.md#changing-vanilla-recipes) |
| `LootTableEvents.MODIFY` | 加载战利品表时追加池，使用 [`loot_table_add`](registries.md#loot-tables) |
| `LootTableEvents.MODIFY_DROPS` | `"block_break"` 和 `"entity_death"` 中的 `drops`，或用 [`"loot"` 提供者](providers.md#loot)处理其支持的战利品表 |
| 为自定义生物调用 `BiomeModifications.addSpawn` | 在生物定义中设置 [`spawns`](entities.md#spawning-by-itself) |
| `CommandRegistrationCallback` | [`@command`](commands-and-permissions.md) |
| `AttachmentRegistry`、`SavedData` | 用 [`@save` 和 `@session`](data-and-config.md) 按玩家、实体、区块、世界或插件保存记录 |
| 自定义方块实体上的数据 | [`BlockIdentity`](data-and-config.md#data-on-a-custom-block-entity)，或在 live 实例中用 `live_block_entity_write` |
| 配置文件或配置库 | [`@config`](data-and-config.md#config)，配置保存在 `plugins/<id>/config.toml` 中 |
| Transfer API 的 `Storage<T>` | 在 live 实例中，用 [`calcite.transfer`](live-instance.md#containers-and-stacks) 访问其他插件的存储，响应 `storage_read` 和 `storage_move` 来提供自己的存储。[单位和其他加载器的名称](porting-neoforge.md#items-fluids-and-energy) |
| 供其他模组使用的 API | [服务](services.md) |

默认情况下，插件的 `data/` 在世界的数据包之后加载，优先级更高。Fabric 模组的文件优先级则低于世界的数据包。要保留 Fabric 的优先级，请在插件的 `pack.mcmeta` 中设置 [`below_world`](registries.md#in-a-data-pack)。

原版客户端看到的是自定义方块的 `shown` 状态或模板，以及自定义物品的 `base`。物品如果没有 `base`，客户端就必须安装相应的模组。见[客户端](registries.md#clients)。

## 网络通信 {#networking}

只要插件使用相同的通道，写出的字节也完全相同，客户端模组就能继续工作。Calcite 不知道模组用了哪些 `StreamCodec`，因此每个负载都要由插件自行读写。

| Fabric API | Calcite |
| --- | --- |
| 读写字段 (`FriendlyByteBuf`) | [`PayloadReader`, `PayloadWriter`](raw-packets.md#reading-and-writing-fields) |
| `PayloadTypeRegistry`、`ServerPlayNetworking.registerGlobalReceiver` | 先用 [`channel_register`](raw-packets.md#custom-payload-channels) 注册通道，之后每收到一个负载就会有一次消息调用 |
| `ServerPlayNetworking.send` | `custom_payload_send` |
| `ServerConfigurationNetworking` | [`config_task_register`](raw-packets.md#configuration-tasks) |
| 注册表同步 | 服务器不会自动发送同步数据。将客户端的编号传给 [`registry_remap`](raw-packets.md#registry-remapping)。 |
| `DynamicRegistries.registerSynced` | [`pack_registry_send`](raw-packets.md#data-pack-registries) |

插件在网络端收到负载，无法直接操作世界。请用 [`message_send`](tasks-and-messages.md#messages) 把负载转发到玩家所在的区域。插件的配置任务运行期间，插件的负载会改为交给该任务。在游戏阶段，[live 实例](live-instance.md#clients-with-the-mod)会直接收到自己命名空间下的负载。

## Mixin {#mixins}

Calcite 不支持 mixin。先弄清楚 mixin 要做什么，再依次尝试以下方法：

1. 找到可以取消或更改该操作的[事件](events.md)。
2. 用[提供者](providers.md)包装或替换整个系统，例如战斗、生物 AI、方块规则、流体、生物生成、交易或世界生成。
3. 使用 [live 实例](live-instance.md)。服务器在处理点击操作前会先询问它。

如果这些方法都无法在需要的地方介入，请[提交 issue](https://github.com/ellipog/calcite/issues)，说明模组在什么时候更改了什么。Calcite 可以在不影响其他插件的情况下添加事件和函数。

## 没有对应功能的情况 {#without-a-counterpart}

- Calcite 无法像 `BiomeModifications.addFeature` 那样通过代码向现有生物群系添加地物。请在 `data/` 中提供完整的生物群系文件。
- 插件无法使用 Java 库，其他 Fabric 模组也无法调用插件。
