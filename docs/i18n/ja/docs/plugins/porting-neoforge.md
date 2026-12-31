---
title: NeoForge・Forge MOD の移植
description: NeoForge と Forge のイベント、レジストリ、capability に対応する Calcite プラグイン API の機能と、液体とエネルギーの単位の換算方法。
---

# NeoForge・Forge MOD の移植

先に [Fabric MOD の移植](porting-fabric.md)をお読みください。プラグインの種類の選び方、ネットワーク通信、Mixin、対応する機能がないものは、ここでも同じです。このページでは、異なる名前と、3 つのローダーの[ストレージ](#items-fluids-and-energy)を扱います。名前は Minecraft 26.4 向けのものです。

[スキャナー](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx)は、MOD が使う NeoForge または Forge のクラスと、対応する Calcite の機能を一覧表示します。

## イベント {#events}

キャンセルするハンドラーは、[イベント](events.md)がキャンセル可能であれば、`Event.cancel` を呼び出すハンドラーに書き換えます。Forge で名前が異なる場合は、括弧内に示します。

| NeoForge (Forge) | Calcite |
| --- | --- |
| `ServerStartedEvent`、`ServerStoppingEvent` | `"server_started"`、`"server_stopping"` |
| `ServerTickEvent` (`TickEvent.ServerTickEvent`) | `"tick_start"`、`"tick_end"`、または [`@every`](tasks-and-messages.md#tasks) |
| `PlayerLoggedInEvent`、`PlayerLoggedOutEvent` | `"player_join"`、`"player_quit"` |
| `PlayerRespawnEvent`、`PlayerChangedDimensionEvent` | `"player_respawn"`、`"player_change_world"` |
| `ServerChatEvent` | `"player_chat"`。メッセージは変更できません。 |
| `RightClickBlock`、`RightClickItem`、`EntityInteract` (`EntityInteractSpecific`) | `"player_interact_block"`、`"player_use_item"`、`"player_interact_entity"` |
| `LeftClickBlock`、`AttackEntityEvent` | `"player_attack_block"`（クリックの開始時のみ）と `"player_attack_entity"` |
| `EntityPlaceEvent` | `"block_place"`（プレイヤーのみ） |
| `BreakBlockEvent` (`BlockEvent.BreakEvent`) | `"player_break_check"`。`protect_mining` が必要です。 |
| `BlockDropsEvent` (`setExpToDrop`) | `"block_break"` の `drops` と `xp`（プレイヤーのみ）。何もドロップさせないときは空にします。キャンセルすると破壊が取り消されます。チェストの中身など、すでに一部が出現した種類は変更できません。 |
| `LivingIncomingDamageEvent` (`LivingAttackEvent`、`LivingHurtEvent`) | `"entity_damage"`。盾と防具より前に届くため、`amount` からは攻撃で倒れるかどうかは分かりません。対象が無視する攻撃では届きません。 |
| `LivingDeathEvent`、`LivingDropsEvent` | `"entity_death"`、`"player_death"` と、それぞれの `drops`。死亡を防ぐには `"entity_damage"` をキャンセルします。 |
| `EntityJoinLevelEvent` | `"entity_spawn"`。ただし、チャンクと一緒に読み込まれるエンティティは対象外です。 |
| `RegisterCommandsEvent` | [`@command`](commands-and-permissions.md) |

## コンテンツとデータ {#content-and-data}

| NeoForge (Forge) | Calcite |
| --- | --- |
| `DeferredRegister` | [`@block`、`@item`、`@entity`、`@fluid`](registries.md#example)、または `registry_register` |
| `AttachmentType` (`AttachCapabilitiesEvent`) | [`@save` と `@session`](data-and-config.md) |
| 独自の capability | [サービス](services.md) |
| `ModConfigSpec` (`ForgeConfigSpec`) | [`@config`](data-and-config.md#config) |
| グローバルルートモディファイア | プールを追加する [`loot_table_add`](registries.md#loot-tables)、[`"loot"` プロバイダー](providers.md#loot)（対応するテーブルのみ）、または上記の `drops` |
| バイオームモディファイア | 独自の Mob には [`spawns`](entities.md#spawning-by-itself)。それ以外は、バイオームファイル全体を `data/` に入れます。 |
| データマップ | なし。ただし `Flammable` には、自分のブロックの `ignite` と `burn` キーが対応します |
| `RegisterPayloadHandlersEvent` (`SimpleChannel`) | [`channel_register`](raw-packets.md#custom-payload-channels) |

## アイテム、液体、エネルギー {#items-fluids-and-energy}

[live インスタンス](live-instance.md#containers-and-stacks)では、`calcite.transfer` でほかのプラグインのストレージにアクセスできます。

| Fabric | NeoForge | Forge | Calcite |
| --- | --- | --- | --- |
| `Storage<ItemVariant>` | `ResourceHandler<ItemResource>` | `IItemHandler` | `ItemStorage` |
| `Storage<FluidVariant>` | `ResourceHandler<FluidResource>` | `IFluidHandler` | `FluidStorage` |
| Team Reborn の `EnergyStorage` | `EnergyHandler` | `IEnergyStorage` | `EnergyStorage` |
| `SlottedStorage` | `index` | `slot` | `slot(n)` |
| `ContainerItemContext` | `ItemAccess` | スタックの capability | `HeldItems`、`HeldFluids`、`HeldEnergy` |
| `Transaction` | `Transaction` | `simulate` | `simulate`、`move_to` |
| `EntityApiLookup` | `EntityCapability` | エンティティの capability | なし |

- 何もロールバックされません。`move_to` は先に両側で試し、余った分を戻します。`unconfirmed` の分は届いている可能性があるため、もう一度移動しないでください。
- どの呼び出しも、移動した量を返します。Forge の `insertItem` は、入らなかった分を返します。
- `HeldItems`、`HeldFluids`、`HeldEnergy` が変更するのは自身の `stack` だけです。直後に元のスロットへ戻してください。戻さないと、移動した分が失われるか、二重になります。
- バニラのチェストやかまどなどのコンテナでは、`ItemStorage` は `not_found` になります。それらには `live_container`、`live_container_read`、`live_container_set` を使ってください。
- 自分のストレージを提供するには、定義に [`storage: 1b`](live-instance.md#containers-and-stacks) を設定します。ブロックでは `storage_read` と `storage_move`、アイテムでは `item_storage_read` と `item_storage_move` に応答します。

### 単位 {#units}

| | Fabric | NeoForge、Forge | Calcite |
| --- | --- | --- | --- |
| バケツ | 81000 droplet | 1000 mB | 81000 droplet |
| エネルギー | 1 E | 1 FE | 1 |
| 量の型 | `long` | 移動は `int`、NeoForge の読み取りは `long` | `i64` |

1 mB は 81 droplet です。Fabric の量はそのまま使えます。mB で表された容量、レシピの量、速度に 81 を掛け、droplet のまま保持し、mB を表示するときやクライアント MOD に送るときだけ割ります。mB で数えるタンクは、端数処理で液体を失います。バニラの瓶は 27000 droplet で、mB では整数になりません。
