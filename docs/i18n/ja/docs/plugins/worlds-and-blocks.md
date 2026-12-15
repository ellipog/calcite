---
title: ワールドとブロック
description: ワールドの検索、ブロックとブロックエンティティの読み書き、チャンクセクション全体、サウンド、パーティクル。
---

# ワールドとブロック

プラグインはワールドを `World` ハンドルで指定します。ハンドルは読み込まれたディメンションごとに 1 つです。ブロックの呼び出しは、ワールドと、呼び出し元のリージョン内の `BlockPos` を受け取ります。ブロックは[ワールド生成](worldgen.md)と同じく、ランタイムのブロックステート ID です。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

ホストはワールドを検索でき、[モブ AI プロバイダー](providers.md#mob-ai)と[戦闘プロバイダー](providers.md#combat)の呼び出し、および[カスタムブロックやカスタムエンティティのコールバック](registries.md#callbacks)の中ではブロックとハイトマップを読み取れます。ブロックの変更はまだできず、それ以外のブロック、チャンク、サウンド、パーティクルの呼び出しはすべて `unsupported` を返します。

## ワールド {#worlds}

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `world_by_name(name)` | `minecraft:the_nether` などのディメンション ID に対応する、読み込まれたワールド。 | `not_found`。ホストにワールドの一覧がない場合は `wrong_phase`。 |
| `world_name(world)` | ワールドのディメンション ID。ワールド生成の呼び出し内でも使えます。 | 読み込まれていないワールドは `stale_handle`。 |
| `world_top_y(world, x, z, heightmap)` | バニラのハイトマップ（`HEIGHTMAP_WORLD_SURFACE` など）のいずれかで見た、列内で最も高いブロックの 1 つ上の Y。`mob_ai` と `combat` の呼び出し、およびカスタムブロックやカスタムエンティティのコールバックの中で、`block_get` と同じブロックから読み取ります。 | `HEIGHTMAP_WORLD_SURFACE_WG` と `HEIGHTMAP_OCEAN_FLOOR_WG` には `bad_argument`。この 2 つは生成中のチャンクだけが持ちます。別のワールドや呼び出し元のリージョン外の列には `out_of_region`。列のチャンクが完全に読み込まれていなければ `not_found`。読み込まれていないワールドには `stale_handle`。それらの呼び出しの外では `unsupported`。 |
| `world_play_sound(world, sound, at, volume, pitch)` | 範囲内のプレイヤーにサウンドイベントを再生します。音量とピッチは 1 が通常の値です。 | `unsupported`。 |
| `world_particles(world, particle, at, spread, count, speed)` | `/particle` と同じように、範囲内のプレイヤーにパーティクルを表示します。 | `unsupported`。 |
| `world_create(name, settings)` | プラグインの名前空間でワールドを作成または読み込みます。ワールドは次のティックから使えます。`settings` は NBT コンパウンドで、`dimension_type`、`generator`、`storage`、`seed` を持ちます。グローバルインスタンスのみ。`dynamic_worlds` の機能と権限が必要です。 | `unsupported`。 |
| `world_unload(world, save)` | プラグインが作成したワールドをアンロードします。その前に、ワールド内のプレイヤーをオーバーワールドのスポーン地点に移動します。`dynamic_worlds` が必要です。 | `unsupported`。 |

信頼されていないプラグインは、サーバー管理者が `plugins/capabilities.toml` で付与した場合にだけ `dynamic_worlds` 権限を得ます。信頼されたプラグインは要求すれば得られます。どちらの場合も、ホストはこの機能をまだ提供していません。

## ブロック {#blocks}

書き込みは、バニラの `setBlock` と同じく `BLOCK_UPDATE_*` フラグを受け取ります。通常の値は `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS` です。書き込みには `world_write` が必要です。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `block_get(world, pos)` | 位置にあるブロックステート。`mob_ai` と `combat` の呼び出しの中で使えます。`sense` ではこのティックでどのエンティティも動く前の状態、`act` ではモブの番が始まった時点の状態で、それまでの番による変更を含みます。`combat` では攻撃の時点の状態です。カスタムブロックやカスタムエンティティのコールバックの中でも使え、コールバックが実行される時点の状態です。ワールドの上下は `minecraft:void_air` です。 | 別のワールドや呼び出し元のリージョン外の位置には `out_of_region`。チャンクが完全に読み込まれていなければ `not_found`。読み込まれていないワールドには `stale_handle`。それらの呼び出しの外では `unsupported`。 |
| `block_set(world, pos, state, flags)` | 位置のブロックステートを設定します。 | `unsupported`。 |
| `blocks_read(world, box)` | `BlockBox` 内（両端の角を含む）のすべてのステート。Y、次に Z、次に X の順に並んだリトルエンディアンの `u32`。X が最も速く変わります。最大 4,096 ブロックで、たとえば 16×16×16 の立方体です。`mob_ai` と `combat` の呼び出し、およびカスタムブロックやカスタムエンティティのコールバックの中で、各ブロックを `block_get` と同じように読み取ります。 | 4,096 ブロックを超える場合や、辺の向きが逆の場合は `bad_argument`。別のワールドや、呼び出し元のリージョン外のチャンクにかかるボックスには `out_of_region`。ボックス内のチャンクが完全に読み込まれていなければ、何も読まずに `not_found`。読み込まれていないワールドには `stale_handle`。それらの呼び出しの外では `unsupported`。 |
| `blocks_write(world, box, states, flags)` | 同じ順序で、ボックス内のすべてのステートを設定します。 | `unsupported`。 |
| `block_entity_nbt_read(world, pos)` | `/data get block` で表示されるブロックエンティティの NBT。 | `unsupported`。 |
| `block_entity_nbt_merge(world, pos, nbt)` | `/data merge block` と同じように NBT をブロックエンティティにマージし、クライアントに送信します。 | `unsupported`。 |

## チャンク {#chunks}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | セクション全体のステートとバイオーム。`ChunkSection` として返します。 | `unsupported`。 |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | セクション全体を置き換え、ライティングを再計算してクライアントに送信します。`world_write` が必要です。 | `unsupported`。 |
| `chunk_at(world, chunk_x, chunk_z)` | チャンク座標にあるチャンク。NBT の取得に使います。 | `unsupported`。 |
| `chunk_nbt_read(chunk)` | Anvil が保存する形式のチャンクの NBT。`scratch_read` で読むスクラッチバッファに入ります。 | `unsupported`。 |

まだホストにないもの：`world_play_sound`、`world_particles`、`world_create`、`world_unload`、`block_set`、`blocks_write`、`block_entity_nbt_read`、`block_entity_nbt_merge`、`chunk_section_read`、`chunk_section_write`、`chunk_at`、`chunk_nbt_read`。これらは `unsupported` を返します。

リファレンス（英語）：[ワールド](../../../../../docs/plugins/api/world.md)、[ブロック](../../../../../docs/plugins/api/block.md)。
