---
title: エンティティ
description: エンティティの位置、動き、状態の読み取りと、エンティティのスポーン、移動、ダメージ、変更。
---

# エンティティ

プラグインはエンティティを `Entity` ハンドルで指定し、`EntitySnapshot` として読み取ります。エンティティの呼び出しはリージョンで実行され、そのリージョン内のエンティティに対して使えます。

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

通常のリージョンイベント、プレイヤーに追従するタスク、リージョンコマンドでは、同じリージョンのエンティティを読み取り、`world_write` で変更を予約できます。読み取りに予約済みの変更は反映されません。変更はステップの終了時に順に適用され、呼び出しが失敗した場合は破棄されます。[モブ AI](providers.md#mob-ai)と[戦闘](providers.md#combat)のルールは変わりません。

## スナップショット {#snapshots}

`entity_snapshot(entity)` は `EntitySnapshot` を返します。

| フィールド | 内容 |
| --- | --- |
| `entity` | エンティティのハンドル。 |
| `kind` | エンティティタイプのレジストリエントリ。`id_name` に使います。 |
| `uuid_most`, `uuid_least` | UUID。 |
| `x`, `y`, `z` | 位置。 |
| `vx`, `vy`, `vz` | 動き。単位は 1 ティックあたりのブロック数です。 |
| `yaw`, `pitch` | 向き。 |
| `health` | 体力。生物でないエンティティでは 0。 |
| `flags` | 1 接地、2 スニーク中、4 ダッシュ中、8 炎上中、16 透明、32 発光、64 生物、128 プレイヤー。 |

見つからないエンティティに対しては `stale_handle`、ほかのリージョンのエンティティに対しては `out_of_region` で失敗します。

## 呼び出し {#calls}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `entity_snapshot(entity)` | 上記のとおりエンティティを読み取ります。 | `stale_handle`、`out_of_region`。 |
| `entities_in_box(world, box)` | 参加順のプレイヤーに続き、ID 順のその他のエンティティ。 | `out_of_region`, `bad_argument`. |
| `entity_spawn(world, kind, at, nbt)` | リージョン内での召喚を予約し、ハンドルを返します。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove(entity)` | プレイヤー以外のエンティティを、倒さずアイテムも落とさずに削除します。 | `denied`, `stale_handle`, `out_of_region`. |
| `entity_teleport(entity, to)` | 同じリージョンのエンティティをテレポートします。リージョンをまたぐプレイヤーの移動はバリアで処理します。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | 速度を設定します。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_damage(entity, amount, source, attacker)` | サーバーのルールに従ってダメージを与えます。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_heal(entity, amount)` | 最大体力まで回復します。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | ステータス効果を付与します。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove_effect(entity, effect)` | ステータス効果を取り除きます。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_nbt_read(entity)` | `/data get entity` で表示されるエンティティの NBT。 | `stale_handle`, `out_of_region`。 |
| `entity_nbt_merge(entity, nbt)` | `/data merge entity` と同じように、NBT をエンティティにマージします。`world_write` が必要です。 | `stale_handle`, `out_of_region`, `denied`。 |

読み取りにはプレイヤーの NBT とカスタムエンティティが保持するキーも含まれます。マージはエンティティの UUID を保持し、コマンドと同様にプレイヤーは変更できません。セレクターでは `@e[type=my_plugin:wisp]` のように登録済みの種類を指定できます。 保持されたキーの名前がカスタムデータスロットと同じで、値がそのコーデックに適合する場合、その値がスロットに使われます。

## カスタムのエンティティタイプ {#custom-entity-types}

プラグインが[登録](registries.md)したエンティティタイプは、`entity_spawn` で、また `summonable` なら `/summon` でスポーンします。そのエンティティは、位置、回転、タグなど、どのエンティティにもあるものを持ち、大きさはその種類のもので、0 × 0 にもできます。まだ自分では動きません。保存するときは、プラグイン自身のキーなど、サーバーが読まないキーをすべて残します。保存されたエンティティは、そのプラグインが読み込まれていなければ、チャンクの読み込み時に破棄されます。バニラが知らない種類のエンティティを破棄するのと同じです。

[リマップ](raw-packets.md#registry-remapping)でカスタムの種類を知っているクライアントには、その種類を送ります。それ以外には `add_entity` でバニラの `template` を送り、省略時はエンティティを送りません。`modded_clients` がなければ `width`、`height`、`eye_height` はテンプレートと一致する必要があり、一致しないと登録は `bad_argument` を返します。テンプレートの範囲内の `data` スロットには同じインデックスのシリアライザーが必要で、範囲外のスロットはバニラのクライアントに送りません。保存時はカスタムの種類の ID を保持します。

リファレンス（英語）：[エンティティ](../../../../../docs/plugins/api/entity.md)。
