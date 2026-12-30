---
title: エンティティ
description: エンティティをスポーン、移動、回復、削除し、ダメージを与え、データを読み取り、Mob の行き先と攻撃対象を指定します。
---

# エンティティ

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ハンドルで扱うエンティティと、エンティティのスナップショットの一括取得。

## entity_snapshot

エンティティの位置、動き、体力、フラグ。プレイヤーはどこでも取得できます。`mob_ai` では行動中の Mob は現在、それ以外はティックの `sense` 開始時点の状態です。`combat` では `combat` プロバイダーの指定に従います。それ以外で Mob のハンドルを渡すと `unsupported` を返します。通常のリージョン呼び出しでは、呼び出しのスナップショットからローカルのエンティティを取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 40 | 1.0 | region, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_snapshot(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |

結果: [`layout:EntitySnapshot`](types.md#entitysnapshot). スナップショット。

## entity_spawn

呼び出しの戻り後に `/summon` と同じようにエンティティを生成します。呼び出し中に `/summon` と同じ順序で ID と UUID を割り当て、エンダードラゴンの部位には直後の ID を割り当てます。`/summon` が一緒に追加する乗り物や乗り手 (スパイダージョッキーなど) は、呼び出しの他の生成より後に割り当てます。通常のリージョンイベント、タスク、コマンドでは ID を予約できるときに生成できます。それ以外は `wrong_phase` です。他ワールドやリージョン外は `out_of_region`、グローバルコマンドは `wrong_scope`、召喚できないタイプやピースフルで `/summon` が拒むタイプは `denied`。呼び出しが異常終了すれば何も生成しません。 `player_death` ハンドラは、エンティティの処理ターン外でエンティティを生成できます。エンティティのティック中やリージョンをまたぐエンティティ効果の配信中に死亡した場合もハンドラは実行されますが、`entity_spawn` は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 41 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | 召喚可能なバニラまたはカスタムのエンティティタイプ。 |
| `at` | [`layout:Vec3`](types.md#vec3) | このリージョン内の生成位置。 |
| `nbt` | `bytes` | エンティティに追加する NBT。空でもかまいません。 |

結果: [`handle:entity`](README.md#handles). 新しいエンティティ。

## entity_remove

エンティティを殺さずに取り除きます。何もドロップしません。通常のリージョン呼び出しでは操作をキューに追加します。プレイヤーは取り除けません (`denied`)。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 42 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_remove(uint64_t ctx, uint64_t entity);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |

成功時は 0 を返します。

## entity_teleport

エンティティのテレポートを要求します。リージョン外へ移動する場合はバリアで引き渡します。通常のリージョン呼び出しでは操作をキューに追加します。`player_teleport` ハンドラー内では `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 43 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_teleport(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |
| `to` | [`layout:Location`](types.md#location) | 移動先。 |

成功時は 0 を返します。

## entity_set_velocity

エンティティの速度を設定します。`mob_ai` の `act` と、ゴールの `start`、`stop`、`tick` で行動中の Mob に使え、移動前にほかの指示とともに適用されます。`sense`、`can_use`、`can_continue` では `wrong_phase`、`mob_ai` の呼び出しでは行動中の Mob 以外のエンティティに `denied` を返します。通常のリージョン呼び出しではリージョン内のどのエンティティも対象にでき、操作をキューに追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 44 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_set_velocity(uint64_t ctx, uint64_t entity, const uint8_t* velocity_ptr, size_t velocity_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |
| `velocity` | [`layout:Vec3`](types.md#vec3) | 単位はブロック毎ティック。各成分は有限で -10～10。 |

成功時は 0 を返します。

## entity_damage

バニラのダメージ規則と戦闘プロバイダーに従ってエンティティにダメージを与えます。`mob_ai` の `act` では行動中の Mob のみ対象となり、戻るときに `/damage` と同様に適用されます。プレイヤーにダメージを帰属させないので、攻撃者がプレイヤーや飼い主のいる飼いならした動物・馬なら `bad_argument` です。ただし直前の 100 ティック以内にプレイヤーに傷つけられた Mob の死亡は、バニラの `/damage` と同じくそのプレイヤーの討伐になります。`sense` と `goal` では `wrong_phase`、`mob_ai` の呼び出しでは行動中の Mob 以外のエンティティに `denied` を返します。通常のリージョン呼び出しではリージョン内のどのエンティティも対象にでき、操作をキューに追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 45 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_damage(uint64_t ctx, uint64_t entity, float amount, uint64_t source, uint64_t attacker);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |
| `amount` | `f32` | 防具適用前のダメージ。有限で 0 以上。 |
| `source` | [`handle:registry_entry`](README.md#handles) | ダメージの種類。 |
| `attacker` | [`handle:entity`](README.md#handles) | このリージョン内の攻撃側 Mob、または null。プレイヤー、飼い主のいる飼いならした動物や馬は不可。 ヌルハンドルを指定できます。 |

成功時は 0 を返します。

## entity_heal

生きているエンティティを最大体力まで回復します。`mob_ai` の `act` では行動中の Mob に使用でき、戻るときに適用します。`sense` と `goal` では `wrong_phase`、`mob_ai` の呼び出しでは行動中の Mob 以外のエンティティに `denied` を返します。通常のリージョン呼び出しではリージョン内のどのエンティティも対象にでき、操作をキューに追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 46 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_heal(uint64_t ctx, uint64_t entity, float amount);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |
| `amount` | `f32` | 体力ポイント。有限で 0 以上。 |

成功時は 0 を返します。

## entity_add_effect

生きているエンティティにステータス効果を付与します。`mob_ai` の `act` では行動中の Mob に対して使え、戻るときに `/effect give` と同じように適用されます。`sense` と `goal` では `wrong_phase`、`mob_ai` の呼び出しでは行動中の Mob 以外のエンティティに `denied` を返します。通常のリージョン呼び出しではリージョン内のどのエンティティも対象にでき、操作をキューに追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 47 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_add_effect(uint64_t ctx, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | ステータス効果。 |
| `duration` | `i32` | 持続ティック数。1 以上、無期限は -1。 |
| `amplifier` | `i32` | レベルから 1 を引いた値。0～255。 |
| `flags` | `u32` | 使用できるビット: 1 環境効果、2 パーティクル表示、4 アイコン表示。他のビットは不可。 |

成功時は 0 を返します。

## entity_nbt_read

エンティティの完全な NBT。`/data get entity` の表示と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 48 | 1.0 | region, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_nbt_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |

結果: `bytes`. NBT コンパウンド。

## entity_nbt_merge

`/data merge entity` と同様に NBT をエンティティにマージします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 49 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_nbt_merge(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |
| `nbt` | `bytes` | マージする NBT コンパウンド。 |

成功時は 0 を返します。

## entities_in_box

ボックス内に位置する全エンティティのスナップショットを一度に返します。`mob_ai` 呼び出しでは、プレイヤーの後にティック順で Mob を並べます。`sense` の開始時に、何も移動していない状態です。`combat` 呼び出しでは `combat` プロバイダーの指定に従います。それ以外では `unsupported`。通常のリージョン呼び出しでは、プレイヤーを参加順に、それ以外のエンティティを ID 順に返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 50 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entities_in_box(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | このリージョン内のボックス。 |

結果: [`layouts:EntitySnapshot`](types.md#entitysnapshot). エンティティごとに一つのスナップショット。順序は固定です。

## mob_navigate

Mob にゴールの `moveTo` と同様に点まで歩くよう指示します。ナビゲーションが経路を見つけて移動させます。`mob_ai` の `act` と、ゴールの `start`、`stop`、`tick` では行動中の Mob だけを指定でき、別の Mob には `denied` を返します。`sense`、`can_use`、`can_continue` では `wrong_phase` です。1.45 以降のホストでは、ほかのリージョン呼び出しでも、リージョン内の任意の Mob に使えます。Mob は次に思考するときに一度だけ従います。その場合、Mob でないもの、エンダードラゴン、マネキンには `unsupported` を返します。経路に沿って移動しない Mob（スライム、マグマキューブ、硫黄キューブ、ガスト、ハッピーガスト、ファントム、ヴェックス、コウモリ、イカ、ヒカリイカ、シュルカー）も同じです。それより前のホストは `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob。このリージョンにいるもの。 |
| `to` | [`layout:Vec3`](types.md#vec3) | 移動先は有限の座標で、水平は絶対値 30,000,000 ブロック以内、Y は -4,096～4,096。 |
| `speed` | `f64` | 速度倍率。有限で 0 以上 10 以下。1 は通常の歩行速度。 |

成功時は 0 を返します。

## mob_stop

Mob に経路を破棄させます。`mob_ai` の `act` と、ゴールの `start`、`stop`、`tick` では行動中の Mob だけを指定でき、別の Mob には `denied` を返します。`sense`、`can_use`、`can_continue` では `wrong_phase` です。1.45 以降のホストでは、ほかのリージョン呼び出しでも、リージョン内の任意の Mob に使えます。Mob は次に思考するときに一度だけ従います。その場合、Mob でないもの、エンダードラゴン、マネキンには `unsupported` を返します。それより前のホストは `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob。このリージョンにいるもの。 |

成功時は 0 を返します。

## mob_look_at

Mob に通常の速さで指定の点へ頭を向けさせます。`mob_ai` の `act` と、ゴールの `start`、`stop`、`tick` では行動中の Mob だけを指定でき、別の Mob には `denied` を返します。`sense`、`can_use`、`can_continue` では `wrong_phase` です。1.45 以降のホストでは、ほかのリージョン呼び出しでも、リージョン内の任意の Mob に使えます。Mob は次に思考するときに一度だけ従います。その場合、Mob でないもの、エンダードラゴン、マネキンには `unsupported` を返します。それより前のホストは `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob。このリージョンにいるもの。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 点の座標は有限で、水平は絶対値 30,000,000 ブロック以内、上下は 20,000,000 ブロック以内。 |

成功時は 0 を返します。

## mob_set_target

Mob にターゲットゴール同様に攻撃対象を選ぶか、現在の対象を外すよう指示します。死んだ個体、クリエイティブやスペクテイターのプレイヤー、ガスト、アイアンゴーレムが攻撃しない相手、飼い主など、攻撃できない相手ならターゲットなしになります。飼い主がいる Mob は、飼いならしたオオカミが飼い主のために選ぶ相手だけを選びます。飼い主、クリーパー、ガスト、同じ飼い主のオオカミ、その他の飼いならした動物や馬、飼い主が攻撃できないプレイヤーは不可で、飼い主がオフラインならプレイヤーは選びません。不適格な対象でも `ok` を返し、ターゲットなしになります。クリーパーにヤギを指定すると、バニラ同様に元のターゲットを保持します。`mob_ai` の `act` と、ゴールの `start`、`stop`、`tick` では行動中の Mob だけを指定でき、別の Mob には `denied` を返します。`sense`、`can_use`、`can_continue` では `wrong_phase` です。1.45 以降のホストでは、ほかのリージョン呼び出しでも、リージョン内の任意の Mob に使えます。Mob は次に思考するときに一度だけ従います。その場合、Mob でないもの、エンダードラゴン、マネキンには `unsupported` を返します。それより前のホストは `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob。このリージョンにいるもの。 |
| `target` | [`handle:entity`](README.md#handles) | このリージョン内の、その Mob 自身以外の Mob またはプレイヤー。ターゲットなしは null。 ヌルハンドルを指定できます。 |

成功時は 0 を返します。

## mob_attack

Mob に近接ゴールと同様にエンティティを攻撃させます。思考時に相手が射程内で見えていれば、腕を振ってダメージを与えます。`mob_set_target` が対象にできない死んだエンティティやクリエイティブのプレイヤー、射程外や見えない相手には当たらず、`ok` を返します。攻撃間隔は自動調整されないため、プラグインでクールダウンを設定します。飼い主がいる Mob は `mob_set_target` が選べる相手のみを攻撃します。プラグインがクレームしたタイプの飼いならしたオオカミによるダメージは、飼い主の手柄にはなりません。攻撃力はあるがバニラで近接攻撃しないガーディアン、エヴォーカー、イリュージョナー、ウィッチ、ウィザー、オウム、ウサギなどは攻撃力分、スライムやマグマキューブは大きさに応じたダメージを与え、クリーパーは腕を振ってもダメージなしです。牛や馬など攻撃力のないタイプと、ダメージを与えない最小スライムは `unsupported`。`mob_ai` の `act` と、ゴールの `start`、`stop`、`tick` では行動中の Mob だけを指定でき、別の Mob には `denied` を返します。`sense`、`can_use`、`can_continue` では `wrong_phase` です。1.45 以降のホストでは、ほかのリージョン呼び出しでも、リージョン内の任意の Mob に使えます。Mob は次に思考するときに一度だけ従います。その場合、Mob でないもの、エンダードラゴン、マネキンには `unsupported` を返します。それより前のホストは `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob。このリージョンにいるもの。 |
| `target` | [`handle:entity`](README.md#handles) | このリージョン内の、その Mob 自身以外の Mob またはプレイヤー。 |

成功時は 0 を返します。

## entity_remove_effect

生きているエンティティからステータス効果を取り除きます。`mob_ai` の `act` では行動中の Mob に使え、戻るときに適用されます。`sense` と `goal` では `wrong_phase`、`mob_ai` の呼び出しでは行動中の Mob 以外のエンティティに `denied` を返します。通常のリージョン呼び出しではリージョン内のどのエンティティも対象にでき、操作をキューに追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 152 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_remove_effect(uint64_t ctx, uint64_t entity, uint64_t effect);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | ステータス効果。 |

成功時は 0 を返します。

## entity_world

エンティティがいるワールドを返します。プレイヤーのエンティティにも使えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.20 | region, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_world(uint64_t ctx, uint64_t entity, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |

結果: [`handle:world`](README.md#handles). ワールド。

## entity_by_uuid

すべてのワールドから、ロード済みのエンティティを UUID で検索します。オンラインプレイヤーの UUID では、そのプレイヤーのエンティティを返します。ロードされていなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.20 | net, server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID。 |

結果: [`handle:entity`](README.md#handles). エンティティ。

## entity_filter

プラグインの読み込み中にエンティティのフィルターを作るか、そのとき同じ `spec` で作ったものを返します。指定したすべてのキーを満たすエンティティが通ります。`types` はエンティティタイプの ID のリストで、どれか一つに当てはまれば十分です。`type_tag` はエンティティタイプのタグで、`#` は付けません。`category` は `monster`、`creature`、`misc` などのモブのカテゴリーです。キーがなければすべてのエンティティが通ります。名前空間のない ID はバニラのものです。サーバーにないタイプやタグは何にも一致せず、一度だけログに記録されます。タグは `/reload` の後に読み直されます。知らないキーやカテゴリーは `bad_argument`、1 つのプラグインで 64 個を超えると `budget_exceeded`、読み込み後にプラグインが作っていないフィルターを求めると `not_found` を返します。他のプラグインのフィルターは `stale_handle` です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 438 | 1.43 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_filter(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `spec` | `bytes` | 探すものを表す NBT コンパウンド：`types`、`type_tag`、`category`。どれも省略できます。 |

結果: [`handle:filter`](README.md#handles). フィルター。同じ `spec` からは常に同じものが返ります。

## entity_matches

プレイヤーを含むエンティティがフィルターを通るかどうか。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.43 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_matches(uint64_t ctx, uint64_t entity, uint64_t filter, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。このリージョンにいるもの。 |
| `filter` | [`handle:filter`](README.md#handles) | フィルター。このプラグインのもの。 |

結果: `bool`. 通るかどうか。

## entity_swing

呼び出しが成功したときに生物の腕振りを予約する。攻撃力はリセットしない。前の腕振りの前半や、プレイヤーの手にあるアイテムが腕振りを禁止している場合は何も起こらない。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 461 | 1.74 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | プレイヤー、モブ、防具立てのいずれか。 |
| `hand` | `u32` | メインハンドは 0、オフハンドは 1。 |
| `kind` | `u32` | 動作なしは 0、振り下ろしは 1、突きは 2。 |
| `duration` | `i32` | 基本時間。0 以上のティック数。腕振りは途中で終了できない。 |
| `to_self` | `bool` | 腕を振るプレイヤー本人にも動作を送る。 |

成功時は 0 を返します。

## entity_hurt_animation

呼び出しが成功すると、被ダメージのアニメーションをキューに入れます。ダメージもノックバックも発生しません。対象を追跡中のプレイヤーのほか、明示的に指定すれば本人にも見せられます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 466 | 1.79 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 攻撃を受けたように見せるプレイヤー、モブ、または防具立て。 |
| `yaw` | `f32` | 攻撃が来た方向です。正面を 0 度として時計回りに、有限の値で指定します。本人の視点にだけ影響します。 |
| `viewer` | [`handle:player`](README.md#handles) | 表示先のプレイヤー 1 人。本人も指定できます。省略すると、本人を除き、対象を追跡中の全員に表示します。 ヌルハンドルを指定できます。 |
| `to_self` | `bool` | 表示先または追跡中のプレイヤーに加えて、攻撃を受けた本人にも表示します。ほかのエンティティでは無視されます。 |

成功時は 0 を返します。

## projectile_hit_entity

飛び道具がエンティティに当たる処理をキューに入れます。要求が成功しても `projectile_hit` で取り消せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 475 | 1.86 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_projectile_hit_entity(uint64_t ctx, uint64_t projectile, uint64_t target, uint32_t use_point, const uint8_t* at_ptr, size_t at_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | 矢、投げたアイテム、釣り針、火の玉など、飛行中の飛び道具。 |
| `target` | [`handle:entity`](README.md#handles) | 同じワールドの別のエンティティ。 |
| `use_point` | `bool` | 着弾のゲームイベントに `at` を使います。偽なら命中を処理する時点の飛び道具の位置を使います。 |
| `at` | [`layout:Vec3`](types.md#vec3) | ワールド内の有限な座標。`use_point` が偽なら無視します。 |

成功時は 0 を返します。

## entity_nbt_remove

変更の適用時に最上位の NBT フィールドを 1 つ削除します。存在しない場合は何もしません。プレイヤーと `id`、`UUID`、`Pos` には `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.98 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_nbt_remove(uint64_t ctx, uint64_t entity, const uint8_t* name_ptr, size_t name_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョンのエンティティ。 |
| `name` | `str` | 1 から 65535 バイトのフィールド名。文字どおりに扱います。 |

成功時は 0 を返します。

## entity_damage_with

発生源とプラグインのデータを持つ攻撃をキューに入れます。ダメージの規則はサーバーが決めます。その時点で `direct` や `attacker` が存在しなくても攻撃は有効です。たとえば、自身の命中後に消えた雪玉です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 504 | 1.128 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_damage_with(uint64_t ctx, uint64_t entity, float amount, const uint8_t* source_ptr, size_t source_len, const uint8_t* context_ptr, size_t context_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ダメージを受けるエンティティ。 |
| `amount` | `f32` | 防具による軽減前の有限で非負のダメージ。 |
| `source` | [`layout:DamageSource`](types.md#damagesource) | 位置を示すフラグ 512 のみ指定できます。攻撃者には直接の発生源も必要です。どちらもプレイヤーや飼い主のいる動物は指定できません。 |
| `context` | `bytes` | 最大 4096 バイトのネットワーク NBT 複合タグ。デコードの割り当て上限は 16384 バイトです。空のバイト列は空の複合タグとして扱われます。 |

成功時は 0 を返します。

## entity_weapon

現在の攻撃に使うアイテムスタックを読み取ります。対象外のエンティティは `bad_argument`、参照範囲が制限されている場合は `unsupported` または `wrong_phase`、応答が 1 MiB を超える場合は `budget_exceeded` を返します。別のスレッドがそのエンティティを処理中の場合は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.148 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョンのエンティティ。`whole_world` があれば読み込み済みのすべてのエンティティが対象です。 |

結果: `bytes`. 文字列 `source`（`main_hand`、`off_hand`、`spin`、`arrow`、`spectral_arrow`、`trident`、`snowball`、`ice_ball` のいずれか）と、任意のスタック `item` を持つ無名の NBT 複合タグです。`AttackWeapon.read` がスタックを検証します。

## entities_in_box_filtered

`entities_in_box` と同じ位置を同じ順序で読み取り、登録済みフィルターに一致するエンティティだけを残します。判定にはスナップショット自体を使います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 539 | 1.154 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entities_in_box_filtered(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint64_t filter, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 対象のワールド。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 両端のブロックを含む範囲。 |
| `filter` | [`handle:filter`](README.md#handles) | このプラグインが登録したフィルター。 |

結果: [`layouts:EntitySnapshot`](types.md#entitysnapshot). 一致したスナップショットを問い合わせ順で返します。

## entity_active_item

前回の更新時に使用中だったアイテムを読み取ります。コールバックからローカルの対象エンティティにアクセスできる必要があります。保留中のスロット変更は反映されません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 559 | 1.161 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | プレイヤー、生きている Mob、または防具立て。 |

結果: `bytes`. 最大 1 MiB の無名の NBT 複合タグです。使用中でない場合や使えるスタックがない場合は空です。それ以外は `hand`（Int、0 はメインハンド、1 はオフハンド）、`item`（Compound）、`duration` と `remaining`（Int）を含みます。プレイヤーのみ `block_delay`（Int）が入ることがあります。時間は符号付きのティック数で、`remaining` は負になることもあります。

## entity_display_update

既存の表示エンティティの内容を再読み込みせずに設定を変更します。開始までの遅延を明示した場合だけ、補間を最初からやり直します。明示しないまま変形、ビルボード、明るさ、影の設定、補間時間を変えると、再生中のアニメーションが途中で飛びます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 571 | 1.166 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_display_update(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |
| `nbt` | `bytes` | 設定を格納した NBT コンパウンド。 |

成功時は 0 を返します。

## entity_display_delay

表示エンティティが保持している開始までの遅延を読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 572 | 1.166 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_display_delay(uint64_t ctx, uint64_t entity, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | このリージョン内のエンティティ。 |

結果: `i32`. 符号付きの遅延値（ティック単位）。

## entity_body

エンティティの今の状態のうち、保存データにないものを NBT compound で返します。プレイヤーも対象です。`number` はパケットに入る ID、`box` は当たり判定の箱を表す 6 つの小数、`eyes` は目の高さ、`pose` は姿勢、`vehicle` と `passengers` は UUID です。`flags` は `water`、`lava`、`rain`、`snow`、`bubbles`、`gliding`、`swimming`、`sneaking`、`sprinting`、`glowing`、`invisible`、`climbing`、`blocking` のうち当てはまるものの一覧、`ticks` は生きている時間です。あるときは `target`、`killer`、使っているアイテムの `hand` と `using`、`last_damage` も入ります。すべてのキーはエンティティのガイドにあります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1550 | 1.900 | net, server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_body(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。どのワールドでもかまいません。 |

結果: `bytes`. NBT compound。

## entity_attribute

エンティティの属性を 1 つ、NBT compound で返します。プレイヤーも対象です。`base`、すべての補正を加えた `value`、それぞれ `id`、`amount`、`operation` を持つ `modifiers` が入ります。エンティティにない属性には `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1551 | 1.900 | net, server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_attribute(uint64_t ctx, uint64_t entity, const uint8_t* attribute_ptr, size_t attribute_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。どのワールドでもかまいません。 |
| `attribute` | `str` | 属性。`minecraft:max_health` など。 |

結果: `bytes`. NBT compound。

## world_entities

ワールドに読み込まれているすべてのエンティティのスナップショット。プレイヤーが参加順に並び、続いてほかのエンティティがエンティティ ID 順に並びます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1552 | 1.900 | net, server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_entities(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |

結果: [`layouts:EntitySnapshot`](types.md#entitysnapshot). エンティティごとに 1 つのスナップショット。

## entity_act

エンティティに対する操作をその場で行い、次の呼び出しで結果を読めるようにします。プレイヤーも対象です。この呼び出しがそれまでにエンティティのために予約した変更は、先に行われます。あとで呼び出しが失敗しても取り消されず、プラグインのイベントも起こしません。何をしたかは呼び出した側が知っているためです。イベントの処理中はサーバーが手順の途中なので、その手順が終わったときに行われ、返り値は `{later: 1b}` になります。ネイティブプラグインの操作はいつもこのように待ちます。名前が `get_` で始まる操作は見るだけなので、ハンドラーの中でも結果を返しますが、ネイティブプラグインには `wrong_phase` を返します。できる操作はエンティティのガイドにあります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1553 | 1.900 | net, server | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_act(uint64_t ctx, uint64_t entity, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。どのワールドでもかまいません。 |
| `act` | `str` | 行う操作。`set`、`hurt`、`ride` など。 |
| `with` | `bytes` | 操作に必要なもの。NBT compound。 |

結果: `bytes`. 結果の NBT compound。ないこともあります。

## world_act

`entity_act` がエンティティに対して行うように、ワールドでの操作をその場で行います。`explode` と `save`、見るだけの `get_ray`、`get_structure`、`get_biome`、`get_poi`、`get_near`、`get_burn`、`get_saved` があります。それぞれに必要なものはエンティティのガイドにあります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1554 | 1.900 | server | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `act` | `str` | 行う操作。 |
| `with` | `bytes` | 操作に必要なもの。NBT compound。 |

結果: `bytes`. 結果の NBT compound。ないこともあります。
