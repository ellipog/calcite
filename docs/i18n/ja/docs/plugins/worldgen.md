---
title: ワールド生成
description: ワールド生成プロバイダーで、ディメンションの地形をチャンクセクション単位で生成する方法。
---

# ワールド生成

`"worldgen"` プロバイダーはディメンションの地形を生成します。サーバーはチャンクワーカースレッドで、チャンクとステージごとに 1 回プロバイダーを呼び出し、プラグインは 16x16x16 のセクション単位でチャンクを読み書きします。

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "slab")
pub struct Slab {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// The overworld is solid stone up to Y 0 and air above.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    for y in stage.min_y / 16..0 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 { section.states[i] = STONE }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

取得の仕組みは[プロバイダー](providers.md)と同じです。`providers` 権限、`replace: true`、そして `minecraft:overworld` などのディメンション ID か、すべてのディメンションを表す `*` を対象として指定する必要があります。各ディメンションでは優先度が最も高いものが優先され、サーバー管理者は `plugins/overrides.toml` で指定できます。

## 実行される条件 {#when-it-runs}

次の条件をすべて満たすと、プラグインは `worldgen` 機能を得て、取得が有効になります。

- Calcite がソースからコンパイルするネイティブプラグインであること。`trusted-plugins` のビルド済みライブラリと WASM プラグインには付与されません。
- サーバーが入力を記録しておらず、記録をリプレイしてもいないこと。

この機能がないと `provider_claim` は `unsupported` で失敗し、プラグインは読み込まれません。機能がなくてもプラグインを読み込ませたい場合は、先に `has_feature(FEATURE_WORLDGEN)` で確認してください。

プロバイダーは、ブロックステートを埋めるバニラの `terrain` ステージを置き換えます。ほかのステージは引き続きバニラが実行します：前にバイオーム、後にサーフェスルール、カーバー、地物、モブ。ホストはまだこれらのステージでプロバイダーを呼び出しません。

呼び出しは複数のワーカースレッドで同時に実行されるため、プロバイダーは呼び出し間で状態を保持してはいけません。チャンクに必要なものはすべて、ステージ、シード、チャンク自身のセクションから得られます。失敗またはフォールトした呼び出しはプラグインのフォールト上限に数えられ、プラグインが無効になると、以降のチャンクは次の取得またはバニラが生成します。

## 呼び出し {#calls}

これらはワールド生成の呼び出し内でのみ使え、それ以外の場所では `wrong_phase` で失敗します。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `worldgen_stage()` | `StageInfo`：ワールドのハンドル、ディメンションタイプ、`chunk_x`、`chunk_z`、ワールドの `min_y` と `height`、`stage`。 | |
| `worldgen_seed()` | ワールドのシード、プラグインの ID、チャンク、ステージから作られる `u64` のシード。チャンクを生成するたびに同じ値になります。 | |
| `worldgen_section_read(section_y)` | `ChunkSection`：インデックス `(y * 16 + z) * 16 + x` の 4096 個のブロックステート ID、64 個のバイオーム ID、空気以外のブロック数。`section_y` はセクションのインデックスで、ブロックの Y 座標を 16 で割った値です。 | ワールド外のセクションは `bad_argument`。 |
| `worldgen_section_write(section_y, section)` | なし。ホストが `non_air` を数え直します。 | ワールド外のセクション、または不明なステート ID やバイオーム ID は `bad_argument`。`states` や `biomes` の長さが誤っている場合、または `reserved` が 0 でない場合は `bad_layout`。 |
| `worldgen_heightmap_write(heightmap, heights)` | なし。 | `unsupported`。 |
| `worldgen_add_entity(kind, at, nbt)` | なし。 | `unsupported`。 |
| `worldgen_add_block_entity(pos, nbt)` | なし。 | `unsupported`。 |
| `worldgen_density(function, x, y, z)` | ブロック位置での密度。 | `unsupported`。 |

まだホストにないもの：`worldgen_heightmap_write`、`worldgen_add_entity`、`worldgen_add_block_entity`、`worldgen_density`。これらは `unsupported` を返します。

`world_name` もワールド生成の呼び出し内で使え、`StageInfo` のワールドについて返します。

リファレンス（英語）：[ワールド生成](api/worldgen.md)、[`"worldgen"` プロバイダー](api/providers.md)。
