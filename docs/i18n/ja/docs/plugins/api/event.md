---
title: イベント関数
description: サーバーのイベントを購読し、変更またはキャンセルし、プラグイン独自のイベントを定義します。
---

# イベント関数

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

イベントの購読、現在のイベントの変更とキャンセル、およびプラグイン定義のイベント。

## event_subscribe

プラグインをイベントに登録します。ホストはプラグインが購読したイベントだけを配信するので、未購読のイベントにはコストがかかりません。一部のイベントには `events` のほかにも権限が必要で、なければ `missing_capability` を返します。`block_break_check`、`block_break_committed`、`item_pickup_committed`、`world_restore_result` には `action_audit`、`observe` より前の優先度の `player_break_check` には `protect_mining`、`player_mined` と `player_break_result` には `mine_as_player`、`virtual_menu` には `virtual` が必要です。 `player_teleport_result`、`player_drop_result` と `terrain_result` には `world_write` も必要です。`plugin_broadcast` には `broadcast_filter` が必要です。`service_change` の購読には `messaging` も必要です。`player_profile_result` には `net_http` も必要です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 74 | 1.0 | global, ロード時のみ | `events` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_subscribe(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `event` | `event` | イベント ID。 |
| `priority` | [`enum:Priority`](types.md#priority) | ハンドラーが実行されるタイミング。 |

結果: [`handle:subscription`](README.md#handles). 購読。

## event_cancel

現在のイベントをキャンセルするか、キャンセルを解除します。後続のハンドラーが解除するまでキャンセル状態が続きます。`observe` ハンドラー内、またはキャンセルできない `block_break` などのイベントでは `denied` を返します。イベントが最終的にキャンセルされるかどうかにかかわらず、ハンドラーの処理は戻った時点で確定します。`player_break_check`、`block_break_check`、`player_sign_command` の拒否は取り消せず、取り消そうとすると `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 75 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_cancel(uint64_t ctx, uint32_t cancelled);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `cancelled` | `bool` | キャンセル状態にするかどうか。 |

成功時は 0 を返します。

## event_cancelled

現在のイベントが今の時点でキャンセルされているか。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 76 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_cancelled(uint64_t ctx);
```

該当する場合は 1、そうでなければ 0 を返します。

## event_set_field

現在のイベントの変更可能なフィールドを一つ変更します。後続のハンドラーと、プラグインイベントなら発火元にも反映されます。`observe` ハンドラー内、プラグインイベントの読み取り専用フィールド、またはすでにドロップを生成した `block_break` の `drops` など、変更できなくなったフィールドでは `denied` を返します。組み込みイベントでは、値の型が違う場合やフィールドの範囲外の場合、また、単体でもリスト内でも、アイテムが無効な場合や保存できない場合（`id` がない、未知のアイテムである、データの入れ子が深すぎるなど）に `bad_argument` を返します。`block_break`、`entity_death`、`player_death` の `drops` には、耐久値が残っていない道具も入れられません。プラグインイベントでは、スキーマにないフィールドなら `not_found`、NBT タグが型と異なれば `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 77 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_set_field(uint64_t ctx, const uint8_t* field_ptr, size_t field_len, const uint8_t* value_ptr, size_t value_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `field` | `str` | フィールド名。 |
| `value` | `bytes` | フィールドの型に対応する NBT タグで表した新しい値。空ならオプションフィールドを省略します。プラグインイベントのフィールドは省略できません。 |

成功時は 0 を返します。

## event_define

他のプラグインが購読できるイベントを定義します。稼働中に再ロードしても ID は変わりません。再定義する新バージョンではフィールドを追加できますが、削除したり型や変更可否を変えたりすると再ロードできません。名前やスキーマが不正なら `bad_argument`、今回のロードですでに同名を定義していれば `conflict`、今回の実行中にプラグインが定義したイベントが 256 個を超えると `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 78 | 1.0 | global, ロード時のみ | `messaging` | `plugin_events` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_define(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* schema_ptr, size_t schema_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | プラグインの名前空間内のイベント名。サービスと同じく、`a-z`、`0-9`、`_`、`-`、`.` の 1～128 文字です。 |
| `schema` | `bytes` | フィールドごとのエントリーを持つ NBT コンパウンド。最大 64 個です。各エントリーは、購読者向けに型を示す文字列 `type` とバイトの `mutable` を含むコンパウンドです。後者が 1 なら購読者は `event_set_field` で変更できます。`mutable` がなければ読み取り専用です。 |

結果: `u32`. イベント ID。`plugin_event_base` 以上です。

## event_fire

このプラグインが定義したイベントを発火します。戻る前にこのスコープで購読ハンドラーを実行し、順序とキャンセルは組み込みイベントに従います。各ハンドラーはサービス呼び出しと同様に扱われ、発火元の残り時間が上限で、サービス呼び出しと発火を合わせて深さは最大 4、発火元が成功した場合にのみ変更を保持します。時間不足か、プラグインがすでに呼び出しチェーンにあるハンドラーはスキップします。他のプラグインのイベント、または `mob_ai`、`on_unload`、権限プロバイダーの呼び出し中は `denied`、未知のイベントなら `not_found` を返します。購読の有無に関係なく、ペイロードにスキーマと同じ名前のフィールドが最短形式で一度ずつそろっていない場合、文字列に生のゼロバイトがある場合、1 MiB を超える場合、値の NBT 型がフィールドの型と異なる場合は `bad_argument` です。`on_load` 内では `wrong_phase` を返します。スキーマが独自に名付けた型のフィールドは、それ以上検証しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 79 | 1.0 | region, global, server, live | `messaging` | `plugin_events` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_fire(uint64_t ctx, uint32_t event, const uint8_t* payload_ptr, size_t payload_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `event` | `u32` | `event_define` が返した ID。 |
| `payload` | `bytes` | スキーマの各フィールドを含む NBT コンパウンド。 |

結果: `bytes`. 先頭の 1 バイトはイベントが最終的にキャンセルされた場合は 1、そうでなければ 0 です。その後にハンドラー処理後のフィールドを NBT コンパウンドで返します。変更されなかったフィールドは元のペイロードのバイト列です。

## event_lookup

別のプラグインのイベントを名前で検索し、`event_subscribe` で購読できるようにします。呼び出し元が必須または任意の依存関係を持つ場合は、定義元が先にロードされます。定義元が未ロードかイベントを定義していなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 156 | 1.0 | global, ロード時のみ | `events` | `plugin_events` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `plugin` | `str` | 定義元のプラグイン ID。 |
| `name` | `str` | イベント名。 |

結果: `u32`. イベント ID。

## event_flags

ハンドラーが現在のイベントに対してできることを返します。キャンセルできるか、フィールドを変更できるか、今の時点でキャンセルされているかが分かります。`block_break` のように、常にキャンセルできるとは限らないイベントがあるため、キャンセルを前提とする処理の前に読み取ってください。`observe` ハンドラーでは `cancellable` も `writable` も付きません。イベントハンドラーの外では `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.17 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_flags(uint64_t ctx, uint32_t* out);
```

結果: [`enum:EventFlag`](types.md#eventflag). `EventFlag` のビット。

## event_subscribe_filtered

フィルターを通るエンティティについてだけイベントを購読します。それ以外ではハンドラーは呼ばれません。`entity_death`、`entity_land`、`mob_block_contact`、`player_attack_entity`、`player_spin_contact`、`player_interact_entity`、`effect_apply`、`entity_effect_tick`、`sulfur_launch`、`projectile_hit`、`projectile_enter_liquid`、`portal_use`、`portal_exit` で使え、ほかのイベントでは `bad_argument` を返します。どちらの飛翔体イベントでも、フィルターの対象は飛翔体そのものです。フィルターの有無にかかわらず、プラグインは同じイベントを優先度ごとに 1 回だけ購読でき、2 回目は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 439 | 1.43 | global, ロード時のみ | `events` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_subscribe_filtered(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t filter, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `event` | `event` | イベントの ID。 |
| `priority` | [`enum:Priority`](types.md#priority) | ハンドラーを実行する順番。 |
| `filter` | [`handle:filter`](README.md#handles) | フィルター。このプラグインのもの。 |

結果: [`handle:subscription`](README.md#handles). 購読。

## event_set_required

プラグインが無効になった後も、このプラグインの優先度 `priority` の `player_break_check` ハンドラーなしでプレイヤーがブロックを壊し続けられるかどうかを設定します。この関数で変更しない限り、ハンドラーは必須です。プラグインが無効の間は、サーバーを再起動するまですべての破壊が拒否されます。`required` を false にすると、ハンドラーなしで破壊が続きます。プラグインの実行中にハンドラーの呼び出しが失敗した場合は、これまでどおりその破壊が拒否されます。別のイベントには `unsupported`、破壊を止めることのない `observe` には `bad_argument`、プラグインが `priority` で購読していない場合は `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 443 | 1.47 | global, ロード時のみ | `events` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_set_required(uint64_t ctx, uint32_t event, uint32_t priority, uint32_t required);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `event` | `event` | `player_break_check` の ID。 |
| `priority` | [`enum:Priority`](types.md#priority) | ハンドラーを購読したときの優先度。 |
| `required` | `bool` | ハンドラーなしでは破壊を拒否するかどうか。 |

成功時は 0 を返します。

## event_mend_plan

`item_mend` 中に、対象、修繕量、残す経験値へのそれまでの変更を反映した今回の修繕案を確認します。キャンセルされた場合や対象が無効な場合は経験値を消費しません。このイベント以外では `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 514 | 1.137 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_mend_plan(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. Int 型の `target`、`amount`、`spent`、`left` と Byte 型の `cancelled` を含む無名の NBT コンパウンド。修繕量の上限は対象の損傷量です。後続のハンドラーがこの案を変更できます。

## event_levels

プラグインが購読している組み込みイベントを、`event_subscribe` の優先度の代わりに、`EventLevel` の 6 つの段階のうちどれで受け取るかを指定します。呼び出しが終わった時点から有効で、サーバーの実行中にも変更できます。空の集合にすると、そのイベントではプラグインが呼び出されません。同じ段階では、登録された順に呼び出されます。`early`、`normal`、`late` は `Priority` のものと同じで、`observe` は 6 つすべての後です。各呼び出しは、どの段階のものかを示します。ターゲットは、イベントの ID に集合の 2^40 倍を足したものです。間にほかのリスナーがいない連続した段階は、1 回の呼び出しにまとめられます。そのイベントの `@on` ハンドラーは、呼び出しのたびに実行されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 754 | 1.193 | region, global, net, server, live | `events` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_event_levels(uint64_t ctx, uint32_t event, uint32_t levels);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `event` | `event` | イベントの ID。プラグイン独自のイベントは `bad_argument`、プラグインが購読していないイベントは `not_found` を返します。 |
| `levels` | [`enum:EventLevel`](types.md#eventlevel) | `EventLevel` のビット。なしは 0 です。それ以外のビットは `bad_argument` を返します。 |

成功時は 0 を返します。
