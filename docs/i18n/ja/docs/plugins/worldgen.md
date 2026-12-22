---
title: ワールド生成
description: プラグインでディメンションを生成する方法。地形だけの置き換えから、ジェネレーター全体まで。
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

取得の仕組みは[プロバイダー](providers.md)と同じです。`providers` 権限が必要で、`minecraft:overworld` などのディメンション ID か、すべてのディメンションを表す `*` を対象として指定する必要があります。ステージをラップする場合を除き、`replace: true` も必要です。各ディメンションでは優先度が最も高いものが優先され、サーバー管理者は `plugins/overrides.toml` で指定できます。`stages:` がなければ、取得の対象はブロックステートを埋める `terrain` ステージだけで、ラップはできません。

`stages:` は、取得の対象をマスクで選びます：各 [`WorldgenStage`](../../../../../docs/plugins/api/types.md#worldgenstage) は `1 << stage`、スポーン位置は 128、構造物の検索は 256、バイオームの検索は 512、基礎の高さは 1024 です。`stages: 36` は `terrain` と `features` を対象にします。チャンクのステージをラップするには、`replace: true` を省きます。`stages:` を指定すると、`@override` は `provider_claim` の代わりに `worldgen_claim` で登録します。`worldgen_claim` は、空のマスク、不明なビット、`*` でも名前空間付き ID でもない対象では `bad_argument`、プラグインがその対象のステージのいずれかをすでに取得していれば `conflict`、読み込み後は `wrong_phase` で失敗します。

## 実行される条件 {#when-it-runs}

ネイティブプロバイダーは、`compile-source-plugins=true` を設定し、ID を `trusted-plugins` ではなく `trusted-source-plugins` に登録して、サーバーがソースからビルドする必要があります。ビルド済みのネイティブライブラリでは地形を生成できません。WASM プロバイダーには、どちらの設定も必要ありません。記録には確定した地形が保存され、リプレイはプロバイダーを呼び出さずにその結果を読み込みます。

この機能がないと `provider_claim` は `unsupported` で失敗し、プラグインは読み込まれません。`@override` は機能の有無にかかわらずプラグインの読み込み中に取得を行うため、省略可能にしたいプロバイダーには独自の登録が必要です。1 つの方法は、プロバイダーを別のプラグインに分けることです。プラグインを 1 つのままにするなら、`Part` を自分で実装し、その `part_target` から `has_feature(FEATURE_WORLDGEN)` が真のときだけ生成されたプロバイダーの `part_target` を呼び出し、`part_call` をそれに転送します。

`initial_mobs` のラッパーは、バニラのスポーンを維持または抑止し、`worldgen_add_entity` でエンティティを追加できますが、バニラのモブを調べたり書き換えたりすることはできません。バニラのスポーンは引き続き照明計算の後に行われ、プロバイダーのエンティティには通常の ID とシードが使われます。リプレイは記録されたスポーンの判断とエンティティを使います。

ステージのマスクでは、サーフェスルールとカービングは単一の `surface_and_carvers` ステージですが、プラグインが `carvers` を取得すると分かれます。その場合、`surface_and_carvers` はサーフェスルールだけを適用し、その後に `carvers` が実行されます。バニラに処理を渡すだけのラッパーは、バニラと完全に同じチャンクを生成する必要があります。

スポーン位置、構造物とバイオームの検索、基礎の高さは置き換えのみ対応しています。ラップ用のマスクにいずれかを含めると `bad_argument` が返ります。

`structure_starts` の置き換えは、保存形式の構造物の開始データを NBT リストにして `invocation_output` で返します。無効な開始データが一つでもあれば、結果全体を破棄して警告を出します。明示的に要求された場合に限りバニラに委ねます。リプレイはプロバイダーを呼び出さず記録済みの出力を使い、保存したワールドから開始データを変更せずに読み込みます。

呼び出しは複数のワーカースレッドで同時に実行されるため、プロバイダーは呼び出し間で状態を保持してはいけません。チャンクに必要なものはすべて、ステージ、シード、チャンク自身のセクションから得られます。失敗またはフォールトした呼び出しはプラグインのフォールト上限に数えられ、プラグインが無効になると、以降のチャンクは次の取得またはバニラが生成します。

## ジェネレーター全体 {#a-whole-generator}

`@generator` は、プラグインをディメンションのジェネレーターにします。指定したステージでは、バニラは何も生成しません。ステージが失敗するとそのチャンクは生成されず、バニラが代わりに生成することもありません。登録は、プラグインの読み込み中に `worldgen_generator` で行われます。

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}

@plugin(id: "plateau")
pub struct Plateau {
    generator: Generate
}

const STONE: u32 = 1

// The height of the land, which a world keeps from the day it's made.
pub fn settings(_ctx: GlobalCtx) -> List<u8> ! AbiError { return [80] }

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", version: "1", stages: 173, settings: "settings")
pub fn generate(ctx: WorldgenCtx, op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let top = i32((try ctx.worldgen_config())[0])
    if op != PROVIDER_WORLDGEN_OP_STAGE { return BlockPos { x: 0, y: top, z: 0 }.encode() }
    let info = try ctx.worldgen_stage()
    if info.stage == WORLDGEN_STAGE_TERRAIN {
        for y in info.min_y / 16..top / 16 {
            var section = try ctx.worldgen_section_read(y)
            for i in 0usize..4096 { section.states[i] = STONE }
            try ctx.worldgen_section_write(y, section)
        }
    }
    if info.stage == WORLDGEN_STAGE_FEATURES { try ctx.worldgen_place_vanilla(VANILLA_PART_FEATURES) }
    return []
}
```

`stages` は、各ステージの `1 << stage` と次の操作の値を足したものです。

| ビット | 値 | 対象 |
| --- | --- | --- |
| 0 | 1 | `structure_starts` |
| 1 | 2 | `biomes` |
| 2 | 4 | `terrain` |
| 3 | 8 | `surface_and_carvers` |
| 5 | 32 | `features` |
| 6 | 64 | `initial_mobs` |
| 7 | 128 | スポーン位置 |
| 8 | 256 | `/locate structure` |
| 9 | 512 | `/locate biome` |
| 10 | 1024 | 基礎の高さ |
| 11 | 2048 | `carvers` |

マスクに含まれないステージはバニラが生成します。`initial_mobs` が失敗した場合、チャンクは最初のモブなしで完成します。失敗した `/locate` の呼び出しは何も見つけません。

バニラは、配置する構造物を地面に合わせます。地形がバニラのものでない場合は、基礎の高さも宣言してください。宣言しないと、村はバニラの地形での高さに置かれます。`/place structure` と、宣言のない `/locate structure` は、引き続きバニラの高さを使います。

### ワールドに保存される内容 {#what-a-world-remembers}

ジェネレーターを使ってワールドを初めて開くと、ジェネレーターのプラグイン、`version`、ステージ、設定が、ディメンションのフォルダーの `data/calcite/generator.dat` に保存されます。既存のワールドにもこのファイルが作られ、以前のチャンクはそのまま残ります。

プラグインがない場合や、`version` またはステージがファイルと異なる場合、新しいチャンクが以前のチャンクと合わなくなるため、サーバーは起動しません。ワールドを作ったときのバージョンをインストールするか、ファイルを削除して新しいものを受け入れてください。保存された設定はプラグインの設定より優先されます。`settings` が使われるのは設定のないワールドだけで、違いがあればログに記録されます。

同じシードと設定から別のチャンクが生成されるようになるときは、必ず `version` を変更してください。

### 多くのチャンクにまたがる処理 {#work-that-covers-many-chunks}

チャンクは複数のワーカーで、任意の順序で生成されます。川や侵食された山のようにチャンクより大きいものは、どのチャンクが最初に必要としても同じ結果にならなければなりません。シードと領域の位置から決まった大きさの領域ごとに計算し、`worldgen_cache_put` で共有してください。キャッシュは速度のためだけのもので、容量はプラグインごとに 256 MiB です。値はいつでも消えることがあるため、同じキーからは必ず同じバイト列を作ってください。キーを最初に見つけられなかった呼び出しがその値を計算し、同じキーを求める他の呼び出しは、値が保存されるかその呼び出しが終わるまで `worldgen_cache_get` で待ちます。値を保存しないキーは要求しないでください。

1 つのステージに使える時間は 500 ms で、キャッシュを埋めるチャンクではそれ以上かかることがあります。[`plugins/capabilities.toml`](capabilities-and-budgets.md) でプラグインの `worldgen-budget-ms` を増やしてください。既定では、1 分以内に 5 回の呼び出しが時間切れになるとプラグインは無効になり、ジェネレーターが無効なワールドでは新しいチャンクが作られません。WASM ビルドには、予算 1 ミリ秒につき 200 万命令という上限もあり、重いコードでは時間より何倍も早く使い切ることがあります。

`features` では、周囲の 8 チャンクも読み書きできます。そこの地形と洞窟は必ず完成していますが、地物はまだのことがあります。ほかのステージでは、キャッシュを使うか、隣の部分をもう一度計算してください。

[`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) モジュールには、パーリンノイズ、シンプレックスノイズ、セルノイズ、尾根や丸い丘を作るオクターブ、歪み、スプライン、シードとハッシュ、そしてキャッシュで共有できる高さの正方格子 `Grid` があります。結果はどのプラットフォームでも、WASM でも同じです。

### チャンクに保存するデータ {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` は、チャンクの生成中に `@save(per: Owner.Chunk)` のレコードを保存します。`terrain` 以降で使えます。以降のステージでは `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` で読みます。チャンクがワールドに入ると、チャンクの保存レコードになり、`chunk_load` イベント以降は `T.of(ctx, chunk)` で読めます。どちらの関数も `calcite.kit` にあります。

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md)（英語）は、これらをすべて使うオーバーワールド全体のジェネレーターです。

## ワーカーキャッシュ {#worker-cache}

ロード時に `provider_claim_ops(claim, 9)` で `init` (3) を、マスク `25` で `init` と `shutdown` (4) を有効にします。チャンクの取得にだけ適用され、スポーン位置と構造物の検索は変わりません。`init` は生のシード、最小 Y、高さ、ワールド ID を受け取ります。`invocation_output` で最大 64 KiB を返します。ステージは `invocation_input` の操作 ID の後ろからバイト列を読みます。ホストは取得とワーカーコピーごとに不変のキャッシュを保持します。

同じ入力から同じバイト列を生成してください。ネイティブのグローバル変数や WASM メモリに状態を保持しないでください。フックにはチャンク、ステージの乱数源、サーバーの時計はありません。アイドル後にはキャッシュが再構築されることがあります。正常にコピーを破棄するとき、`shutdown` はそのバイト列を受け取ります。リプレイは記録済みの地形を読み、フックを実行しません。

## 呼び出し {#calls}

これらを持つのは `WorldgenCtx` だけです。ほかのスコープから ABI 経由で呼び出すと `wrong_scope` で失敗します。チャンクステージではないワールド生成の呼び出し（`spawn_position` 操作など）では、チャンクステージ用の呼び出しは `wrong_phase` で失敗します。

| 呼び出し | 戻り値 | 規則とエラー |
| --- | --- | --- |
| `worldgen_stage()` | `StageInfo`：ワールドのハンドル、ディメンションタイプ、`chunk_x`、`chunk_z`、ワールドの `min_y` と `height`、`stage`。 | |
| `worldgen_seed()` | ワールドのシード、プラグインの ID、チャンク、ステージから作られる `u64` のシード。チャンクを生成するたびに同じ値になります。 | |
| `worldgen_raw_seed()` | 元のワールドシード（`i64`）。Vanilla のディメンションはこれを共有し、動的ワールドは `world_create` のシードを使います。 | |
| `worldgen_section_read(section_y)` | `ChunkSection`：インデックス `(y * 16 + z) * 16 + x` の 4096 個のブロックステート ID、64 個のバイオーム ID、空気以外のブロック数。`section_y` はセクションのインデックスで、ブロックの Y 座標を 16 で割った値です。 | ワールド外のセクションは `bad_argument`。 |
| `worldgen_section_write(section_y, section)` | なし。ホストが `non_air` を数え直します。 | ワールド外のセクション、または不明なステート ID やバイオーム ID は `bad_argument`。`states` や `biomes` の長さが誤っている場合、または `reserved` が 0 でない場合は `bad_layout`。 |
| `worldgen_heightmap_write(heightmap, heights)` | なし。 | 最初の空きブロックの高さを `z * 16 + x` 順に並べた、リトルエンディアンの `i32` 256 個です。範囲は `min_y` 以上 `min_y + height` 以下です。 |
| `worldgen_add_entity(kind, at, nbt)` | なし。 | 座標はチャンク内に限ります。追加 NBT は空か、乗客を含まない名前なしのコンパウンドです。種類と座標はホストが設定します。 |
| `worldgen_add_block_entity(pos, nbt)` | なし。 | 既知のブロックエンティティの `id` を持つ名前なしのコンパウンドです。ホストは指定座標を使い、完成した地形のその座標に対応するブロックがある場合だけ保持します。 |
| `worldgen_density(function, x, y, z)` | ブロック位置での密度。 | ステージ内で `id_resolve` を使い、`REGISTRY_DENSITY_FUNCTION` から関数を解決します。サンプリングは生成中のディメンションのシードとデータパックを使い、ステージの乱数を消費しません。 |
| `worldgen_config()` | このワールドでのジェネレーターの設定。 | `@generator` ではない宣言は `unsupported`。 |
| `worldgen_cache_get(key)`、`worldgen_cache_put(key, value)` | このワールドで宣言のワーカーが共有するバイト列。キーは最大 64 バイト、値は最大 16 MiB です。 | ないキーは `not_found`。 |
| `worldgen_block_get(pos)`、`worldgen_section_read_at(chunk_x, section_y, chunk_z)` | ブロックのステート、またはセクション。 | チャンクの外は `out_of_region`。`features` では周囲の 8 チャンクの外。 |
| `worldgen_block_set(pos, state, flags)` | なし。 | `features` でのみ使えます。 |
| `worldgen_schedule_tick(pos, target, priority)` | なし。チャンクが読み込まれると、ブロックまたは液体が tick を受けます。 | |
| `worldgen_place_vanilla(parts)` | なし。バニラが、バイオームの地物、構造物のパーツ、またはカービングをステージの結果に加えます。 | すでに実行した部分は `conflict`。`surface_and_carvers` 以外でのカービングと、`features` 以外でのその他の部分は `wrong_phase`。 |
| `worldgen_place_feature(id, pos, seed)` | なし。 | `features` でのみ使えます。地物がない場合は `not_found`。 |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | なし。 | `features` でのみ使えます。テンプレートがない場合はログに警告が出ます。 |
| `worldgen_start_structure(structure, any_biome)` | なし。構造物はバニラが配置します。 | `structure_starts` でのみ使えます。 |
| `worldgen_data_write(key, value)`、`worldgen_data_read(chunk_x, chunk_z, key)` | チャンクに保存したプラグインのデータ。それぞれ最大 64 KiB です。 | データがない場合は `not_found`。 |

`worldgen_height_at`、`worldgen_column_read`、`worldgen_biome_at`、`worldgen_climate`、`worldgen_sea_level` は、プラグインがそこに何を生成したかにかかわらず、ディメンションのバニラのジェネレーターの値を、ワールドのどこについても返します。

`features` の呼び出しで配置したものは、呼び出しが終わった後に、要求した順で反映されます。そのため、同じ呼び出しの中で読み戻すことはできません。セクション全体を書き込むと、それより前にそこへ置いたブロックは破棄されます。

`worldgen_sections_read()` と `worldgen_sections_write(bytes)` でステージ全体を転送できます。バッファーには正確に `height / 16` 個のリトルエンディアンの `ChunkSection` が最下段から順に並びます。変換には `ChunkSection.decode_all` と `ChunkSection.encode_all` を使います。読み取りには保留中の書き込みが含まれ、一括書き込みが拒否されても保留中のセクションは変わりません。

セクション、高さマップ、エンティティは、呼び出しが成功した場合だけ反映されます。

`world_name` もワールド生成の呼び出し内で使え、`StageInfo` のワールドについて返します。

リファレンス（英語）：[ワールド生成](../../../../../docs/plugins/api/worldgen.md)、[`"worldgen"` プロバイダー](../../../../../docs/plugins/api/providers.md)。
