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

ホストはプレイヤーのエンティティを `player_entity` を通じて見つけ、モブは [モブ AI プロバイダー](providers.md#mob-ai)と[戦闘プロバイダー](providers.md#combat)の呼び出しの中でだけ見つけます。戦闘プロバイダーの呼び出しでの見え方はその節のとおりです。その呼び出しでは `entity_snapshot` のほかに `entities_in_box` が使え、`act` では自分のモブに対して `entity_set_velocity`、`entity_damage`、`entity_heal`、`entity_add_effect`、`entity_remove_effect` も使えます。コマンドの呼び出しでは `entity_spawn` が使えます。残りはすべて `unsupported` を返します。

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

見つからないエンティティに対しては `stale_handle`、ほかのリージョンのエンティティに対しては `out_of_region` で失敗します。モブ AI の呼び出しの外でモブのハンドルを渡すと `unsupported` を返します。

## 呼び出し {#calls}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `entity_snapshot(entity)` | 上記のとおりエンティティを読み取ります。 | `stale_handle`、`out_of_region`。 |
| `entities_in_box(world, box)` | 位置が `BlockBox` 内にあるすべてのエンティティのスナップショット。順序は固定で、プレイヤー、続いてそのティックの `sense` 呼び出しが始まった時点のモブです。戦闘の呼び出しでは[戦闘](providers.md#combat)のとおりです。モブ AI と戦闘の呼び出しの中でだけ使えます。 | それ以外では `unsupported`。 |
| `entity_spawn(world, kind, at, nbt)` | バニラまたは[カスタム](#custom-entity-types)の種類のエンティティを、`/summon` と同じように、呼び出しが戻るときにスポーンさせ、それを返します。ID と UUID は呼び出しの中で、`/summon` と同じ順序で取り、エンダードラゴンの部位はその次の ID と UUID を取ります。`/summon` が一緒に追加する乗り物や乗り手（スパイダージョッキーのものなど）は、呼び出しのほかのスポーンの後で自分の ID と UUID を取ります。`nbt` は追加のエンティティ NBT、または空です。`world_write` が必要です。コマンドの呼び出しの中でだけ使えます。障害になった呼び出しは何もスポーンさせません。 | ほかのワールドの位置や呼び出しのリージョンの外の位置では `out_of_region`。グローバルなコマンドの呼び出しでは `wrong_scope`。召喚できない種類、またはピースフルで `/summon` が拒む種類には `denied`。ワールドの外の位置、またはコンパウンドでないか `Passengers` を持つ NBT には `bad_argument`。読めない `nbt` には `bad_layout`。コマンドの呼び出しの外では `wrong_phase`。 |
| `entity_remove(entity)` | エンティティを倒さずに削除します。そのため何もドロップしません。`world_write` が必要です。 | `unsupported`。 |
| `entity_teleport(entity, to)` | エンティティを `Location` に移動します。移動先がほかのリージョンにあれば、そのリージョンに引き渡します。`world_write` が必要です。 | `unsupported`。 |
| `entity_set_velocity(entity, velocity)` | 動きを 1 ティックあたりのブロック数で設定します。`world_write` が必要です。モブ AI プロバイダーの `act` で、行動中のモブに対してだけ使え、そのモブのほかの命令と一緒に適用されます。 | `sense` では `wrong_phase`、ほかのエンティティには `denied`、モブ AI の呼び出しの外では `unsupported`。 |
| `entity_damage(entity, amount, source, attacker)` | バニラのルールと戦闘プロバイダーに従って、`/damage` と同じようにエンティティにダメージを与えます。`source` はダメージタイプ、`attacker` はモブまたはなしです。`world_write` が必要です。モブ AI プロバイダーの `act` で、行動中のモブに対してだけ使え、呼び出しが戻るときに適用されます。`attacker` はそのリージョンにいるモブ、またはそのモブ自身です。 | 0 未満または有限でない量、ダメージタイプでない `source`、プレイヤーか飼い主のいる飼いならされた動物や馬である攻撃者では `bad_argument`。攻撃者には `stale_handle` または `out_of_region`。`sense` では `wrong_phase`、ほかのエンティティには `denied`、モブ AI の呼び出しの外では `unsupported`。 |
| `entity_heal(entity, amount)` | 生物のエンティティを、最大体力を上限として回復します。`world_write` が必要です。モブ AI プロバイダーの `act` で、行動中のモブに対してだけ使え、呼び出しが戻るときに適用されます。 | 0 未満または有限でない量では `bad_argument`。`sense` では `wrong_phase`、ほかのエンティティには `denied`、モブ AI の呼び出しの外では `unsupported`。 |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | 生物のエンティティに、`/effect give` と同じように `duration` ティック（無期限は -1）のステータス効果を与えます。`flags`：1 アンビエント、2 パーティクルを表示、4 アイコンを表示。`world_write` が必要です。モブ AI プロバイダーの `act` で、行動中のモブに対してだけ使え、呼び出しが戻るときに適用されます。 | ステータス効果でない `effect`、0 または -1 未満の `duration`、0 から 255 の範囲外の `amplifier`、ほかのビットを含む `flags` では `bad_argument`。`sense` では `wrong_phase`、ほかのエンティティには `denied`、モブ AI の呼び出しの外では `unsupported`。 |
| `entity_remove_effect(entity, effect)` | 生物のエンティティからステータス効果を取り除きます。`world_write` が必要です。モブ AI プロバイダーの `act` で、行動中のモブに対してだけ使え、呼び出しが戻るときに適用されます。 | ステータス効果でない `effect` では `bad_argument`。`sense` では `wrong_phase`、ほかのエンティティには `denied`、モブ AI の呼び出しの外では `unsupported`。 |
| `entity_nbt_read(entity)` | `/data get entity` で表示されるエンティティの NBT。 | `unsupported`。 |
| `entity_nbt_merge(entity, nbt)` | `/data merge entity` と同じように、NBT をエンティティにマージします。`world_write` が必要です。 | `unsupported`。 |

まだホストにないもの：`entity_remove`、`entity_teleport`、`entity_nbt_read`、`entity_nbt_merge`。これらは `unsupported` を返します。

## カスタムのエンティティタイプ {#custom-entity-types}

プラグインが[登録](registries.md)したエンティティタイプは、`entity_spawn` で、また `summonable` なら `/summon` でスポーンします。そのエンティティは、位置、回転、タグなど、どのエンティティにもあるものを持ち、大きさはその種類のもので、0 × 0 にもできます。まだ自分では動きません。保存するときは、プラグイン自身のキーなど、サーバーが読まないキーをすべて残します。保存されたエンティティは、そのプラグインが読み込まれていなければ、チャンクの読み込み時に破棄されます。バニラが知らない種類のエンティティを破棄するのと同じです。

[リマップ](raw-packets.md#registry-remapping)でカスタムの種類を知っているクライアントには、その種類を送ります。それ以外には `add_entity` でバニラの `template` を送り、省略時はエンティティを送りません。`modded_clients` がなければ `width`、`height`、`eye_height` はテンプレートと一致する必要があり、一致しないと登録は `bad_argument` を返します。テンプレートの範囲内の `data` スロットには同じインデックスのシリアライザーが必要で、範囲外のスロットはバニラのクライアントに送りません。保存時はカスタムの種類の ID を保持します。

リファレンス（英語）：[エンティティ](../../../../../docs/plugins/api/entity.md)。
