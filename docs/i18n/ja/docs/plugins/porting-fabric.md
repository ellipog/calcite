---
title: Fabric MOD の移植
description: Fabric API のイベント、レジストリ、ネットワーク通信、ストレージに対応する機能を Calcite のプラグイン API で探す方法と、対応する機能がない場合の対処法。
---

# Fabric MOD の移植

Calcite は Fabric MOD を読み込めません。Java で書かれていないため、MOD から呼び出したり、mixin で変更したりできるクラスがありません。移植するには、MOD のサーバー側を Calx プラグインとして書き直します。データパックのファイルはほとんどそのまま使えます。プラグインが同じプロトコルで通信すれば、プレイヤーは Fabric のクライアント MOD も引き続き使えます。

このページは、Fabric API に慣れていて、Calcite で同じ機能を探している人向けです。Fabric の名前は Minecraft 26.4.1 向けの Fabric API に合わせています。移植に取りかかる前に、[最初のプラグイン](first-plugin.md)をビルドしてみてください。移植版は元の MOD のコードをもとに作るので、MOD のライセンスも確認してください。

[Fabric スキャナー](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) は MOD が使う Fabric API の呼び出しと、対応する Calcite の機能を一覧表示します。

## プラグインの種類を選ぶ {#pick-the-kind-of-plugin}

| MOD の特徴 | 移植先 |
| --- | --- |
| イベントに反応する、コマンドを追加する、またはアイテムや単純なブロックを追加する | 通常のプラグイン。バニラのクライアントで参加でき、[WebAssembly](wasm.md) としてビルドすることもできます。 |
| 機械、ネットワーク、乗り物、独自のスロットを持つメニューがある | [live インスタンス](live-instance.md)を持つプラグイン。メモリ上の状態を保持でき、ワールドへの変更がその場で反映されます。ネイティブ専用で、`live` 権限が必要です。 |
| 対応するクライアント MOD が必要 | どちらでも構いません。`modded_clients` 権限が必要です。[ネットワーク通信](#networking)を参照してください。 |

通常のプラグインは呼び出しと呼び出しの間に何もメモリに残さないため、Java コードの静的フィールドやマップは[保存されるレコードかセッションのレコード](data-and-config.md)に置き換えます。ハンドラーが加えた変更は、ハンドラーが戻るときに反映されます。ハンドラーが失敗すると何も変わりません。

## 簡単な移植例 {#a-small-port}

次の Fabric のコードは、プレイヤーごとに壊したブロックの数を集計します。

```java
static final AttachmentType<Integer> MINED = AttachmentRegistry.createPersistent(
    Identifier.fromNamespaceAndPath("miner", "mined"), Codec.INT);

public void onInitialize() {
    PlayerBlockBreakEvents.AFTER.register((level, player, pos, state, blockEntity) ->
        player.setAttached(MINED, player.getAttachedOrElse(MINED, 0) + 1));
}
```

Calcite では、アタッチメントは `@save` レコードに、コールバックは `@on` ハンドラーになります。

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

`plugin.toml` で `events` と `persistence` の権限を要求します。`Observe` ハンドラーはほかのすべてのハンドラーの後に実行されるので、いずれかのハンドラーがブロックの破壊をキャンセルしたかどうかがわかります。この時点では通常、ブロックはまだその場にあります。

保存されたレコードはプレイヤーが死亡しても残ります。Fabric では、作成時に `copyOnDeath()` を指定しない限り、プレイヤーの死亡時にアタッチメントがリセットされます。

## イベント {#events}

`false` または `InteractionResult.FAIL` を返す Fabric のコールバックは、`Event.cancel` を呼び出すハンドラーに書き換えます。Fabric のコールバックとは異なり、Calcite ではキャンセルされた[イベント](events.md)も後続のハンドラーに届きます。

| Fabric API | Calcite |
| --- | --- |
| `ServerLifecycleEvents.SERVER_STARTED`、`SERVER_STOPPING` | `"server_started"`、`"server_stopping"` |
| `ServerLifecycleEvents.END_DATA_PACK_RELOAD` | `"datapack_reload"`。リロードに成功した場合のみ |
| `ServerTickEvents.START_SERVER_TICK`、`END_SERVER_TICK` | `"tick_start"`、`"tick_end"`。数ティックごとに行う処理には [`@every`](tasks-and-messages.md#tasks) を使います。 |
| `ServerPlayConnectionEvents.JOIN`、`DISCONNECT` | `"player_join"`、`"player_quit"` |
| `ServerPlayerEvents.AFTER_RESPAWN` | `"player_respawn"`。クライアントへの通知の直前に発火し、この時点でもリスポーン地点を変更できます。 |
| `ServerMessageEvents.ALLOW_CHAT_MESSAGE` | `"player_chat"` |
| `UseBlockCallback`、`UseItemCallback`、`UseEntityCallback` | `"player_interact_block"`、`"player_use_item"`、`"player_interact_entity"` |
| `AttackBlockCallback`、`AttackEntityCallback` | `"player_attack_block"`、`"player_attack_entity"` |
| `PlayerBlockBreakEvents.BEFORE` | 破壊を防ぐには `"player_break_check"` をキャンセルします。`protect_mining` が必要です。ドロップと経験値の変更には `"block_break"` を使います。 |
| `PlayerBlockBreakEvents.AFTER` | `"block_break"`。`AFTER` には `Observe` ハンドラーを使います。ブロックがなくなってから処理する必要がある場合は `"block_break_committed"` を使います。これには `action_audit` 権限が必要です。 |
| `ServerLivingEntityEvents.ALLOW_DAMAGE` | `"entity_damage"`。ダメージ量も変更できます。 |
| `ServerLivingEntityEvents.AFTER_DEATH` | Mob には `"entity_death"`、プレイヤーには `"player_death"` |
| `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` | `"player_change_world"` |
| `ServerMobEffectEvents.ALLOW_ADD` | `"effect_apply"`。アイテムの消費、スプラッシュポーション、エリアエフェクトクラウド、効果付きの矢による効果のみ |
| `ServerChunkEvents.CHUNK_LOAD`、`CHUNK_UNLOAD` | `"chunk_load"`（`generated` フィールドで `CHUNK_GENERATE` に相当するかどうかを判別）と `"chunk_unload"` |
| `ServerEntityEvents.EQUIPMENT_CHANGE` | `"player_equipment_changed"`。プレイヤーのみ |

`ServerEntityEvents.ENTITY_LOAD` に完全に対応するイベントはありません。`"entity_spawn"` は新しいエンティティがスポーンしたときに発火しますが、チャンクと一緒に読み込まれたときには発火しません。

## コンテンツとデータ {#content-and-data}

| Fabric | Calcite |
| --- | --- |
| `Registry.register` によるブロック、アイテム、エンティティの種類、流体の登録 | [`@block`、`@item`、`@entity`、`@fluid`](registries.md#example)。ほかのキーやレジストリには `registry_register` |
| `Block`、`Item`、`Entity` のメソッドのオーバーライド | バニラの動作には `template` か `base`、独自の動作には[コールバック](registries.md#callbacks) |
| `FlammableBlockRegistry` | ブロックの `ignite` キーと `burn` キー (自作ブロックのみ) |
| `data/` にあるレシピ、タグ、進捗、ルートテーブル | 同じファイルを[プラグインの `data/`](registries.md#in-a-data-pack) に配置 |
| コードで追加するレシピ | [`recipe_register`](registries.md#recipes) |
| バニラのレシピを変える | [`data/`, `pack.mcmeta`](registries.md#changing-vanilla-recipes) |
| `LootTableEvents.MODIFY` | テーブルの読み込み時にプールを追加するには [`loot_table_add`](registries.md#loot-tables) |
| `LootTableEvents.MODIFY_DROPS` | `"block_break"` と `"entity_death"` の `drops`、または [`"loot"` プロバイダー](providers.md#loot)（対応するテーブルのみ） |
| 独自の Mob に対する `BiomeModifications.addSpawn` | その Mob の定義にある [`spawns`](entities.md#spawning-by-itself) |
| `CommandRegistrationCallback` | [`@command`](commands-and-permissions.md) |
| `AttachmentRegistry`、`SavedData` | プレイヤー、エンティティ、チャンク、ワールド、プラグインごとの [`@save` と `@session`](data-and-config.md) |
| 独自のブロックエンティティのデータ | [`BlockIdentity`](data-and-config.md#data-on-a-custom-block-entity)、または live インスタンスでの `live_block_entity_write` |
| 設定ファイルや設定用ライブラリ | [`@config`](data-and-config.md#config)。設定は `plugins/<id>/config.toml` に保存されます。 |
| Transfer API の `Storage<T>` | live インスタンスで、ほかのプラグインのストレージにアクセスするには [`calcite.transfer`](live-instance.md#containers-and-stacks) を使い、自分のストレージを提供するには `storage_read` と `storage_move` に応答します。[単位とほかのローダーでの名前](porting-neoforge.md#items-fluids-and-energy) |
| ほかの MOD 向けの API | [サービス](services.md) |

既定では、プラグインの `data/` はワールドのデータパックの後に読み込まれ、ワールドのデータパックより優先されます。Fabric MOD のファイルはワールドのデータパックより優先度が低くなります。Fabric と同じ優先順位にするには、プラグインの `pack.mcmeta` で [`below_world`](registries.md#in-a-data-pack) を設定してください。

バニラのクライアントには、カスタムブロックは `shown` で指定したステートかテンプレートとして、カスタムアイテムは `base` として表示されます。`base` のないアイテムを使うには、クライアントに MOD が必要です。[クライアント](registries.md#clients)を参照してください。

## ネットワーク通信 {#networking}

プラグインが同じチャンネルを使い、同じバイト列を書き込めば、クライアント MOD はそのまま動きます。Calcite は MOD の `StreamCodec` を知らないので、ペイロードの読み書きはすべてプラグイン自身が行います。

| Fabric API | Calcite |
| --- | --- |
| フィールドの読み書き (`FriendlyByteBuf`) | [`PayloadReader`, `PayloadWriter`](raw-packets.md#reading-and-writing-fields) |
| `PayloadTypeRegistry`、`ServerPlayNetworking.registerGlobalReceiver` | [`channel_register`](raw-packets.md#custom-payload-channels) で登録すると、ペイロードごとにメッセージの呼び出しが届きます。 |
| `ServerPlayNetworking.send` | `custom_payload_send` |
| `ServerConfigurationNetworking` | [`config_task_register`](raw-packets.md#configuration-tasks) |
| レジストリの同期 | 同期データは自動では送信されません。クライアント側の番号を [`registry_remap`](raw-packets.md#registry-remapping) に渡します。 |
| `DynamicRegistries.registerSynced` | [`pack_registry_send`](raw-packets.md#data-pack-registries) |

ペイロードが届くネットワーク側では、プラグインはワールドを操作できません。[`message_send`](tasks-and-messages.md#messages) でプレイヤーのリージョンに転送してください。プラグインのコンフィグレーションタスクが実行されている間は、そのプラグイン宛てのペイロードは代わりにタスクに届きます。プレイ中は、[live インスタンス](live-instance.md#clients-with-the-mod)が自分の名前空間に属するペイロードを直接受け取ります。

## Mixin {#mixins}

Calcite には mixin がありません。まず mixin の目的を確認してから、次の順に試してください。

1. 対象の操作をキャンセルまたは変更できる[イベント](events.md)。
2. 戦闘、Mob の AI、ブロックのルール、流体、スポーン、取引、ワールド生成などのシステム全体をラップしたり置き換えたりする[プロバイダー](providers.md)。
3. サーバーがクリックを処理する前に問い合わせを受ける [live インスタンス](live-instance.md)。

どの方法でも必要な処理に介入できない場合は、[issue を開いて](https://github.com/ellipog/calcite/issues)、MOD がいつ何を変更するのかを説明してください。ほかのプラグインの動作に影響を与えずにイベントや関数を追加できます。

## 対応する機能がないもの {#without-a-counterpart}

- Calcite では `BiomeModifications.addFeature` のように、コードから既存のバイオームにフィーチャーを追加することはできません。代わりに、バイオームのファイルを丸ごと `data/` に含めてください。
- プラグインから Java ライブラリを使うことも、ほかの Fabric MOD からプラグインを呼び出すこともできません。
