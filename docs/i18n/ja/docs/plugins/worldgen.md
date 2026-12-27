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

取得の仕組みは[プロバイダー](providers.md)と同じです。`providers` 権限が必要で、`minecraft:overworld` などのディメンション ID か、すべてのディメンションを表す `*` を対象として指定する必要があります。ステージをラップする場合を除き、`replace: true` も必要です。各ディメンションでは優先度が最も高いものが優先され、サーバー管理者は `plugins/overrides.toml` で指定できます。`stages:` がなければ、取得の対象はブロックステートを埋める `terrain` ステージだけで、ラップはできません。

`stages:` は、取得の対象をマスクで選びます：各 [`WorldgenStage`](../../../../../docs/plugins/api/types.md#worldgenstage) は `1 << stage`、スポーン位置は 128、構造物の検索は 256 です。`stages: 36` は `terrain` と `features` を対象にします。チャンクのステージをラップするには、`replace: true` を省きます。`stages:` を指定すると、`@override` は `provider_claim` の代わりに `worldgen_claim` で登録します。`worldgen_claim` は、空のマスク、不明なビット、`*` でも名前空間付き ID でもない対象では `bad_argument`、プラグインがその対象のステージのいずれかをすでに取得していれば `conflict`、読み込み後は `wrong_phase` で失敗します。

## 実行される条件 {#when-it-runs}

ネイティブライブラリは、自分でビルドしたものでも、サーバーがビルドしたものでも地形を生成できます。ビルド済みのものに必要なのは、ほかのビルド済みネイティブライブラリと同じく、`require-trusted-plugins=true` のときに ID を `trusted-plugins` に登録することだけです。サーバーにソースからビルドさせるには、`compile-source-plugins=true` を設定し、ID を `trusted-source-plugins` に登録します。WASM プロバイダーには、これらの設定は必要ありません。Calcite 1.0 と 1.1 では、ビルド済みのネイティブライブラリで地形を生成できません。記録には確定した地形が保存され、リプレイはプロバイダーを呼び出さずにその結果を読み込みます。

この機能がないと `provider_claim` は `unsupported` で失敗し、プラグインは読み込まれません。`@override` は機能の有無にかかわらずプラグインの読み込み中に取得を行うため、省略可能にしたいプロバイダーには独自の登録が必要です。1 つの方法は、プロバイダーを別のプラグインに分けることです。プラグインを 1 つのままにするなら、`Part` を自分で実装し、その `part_target` から `has_feature(FEATURE_WORLDGEN)` が真のときだけ生成されたプロバイダーの `part_target` を呼び出し、`part_call` をそれに転送します。

`initial_mobs` のラッパーは、バニラのスポーンを維持または抑止し、`worldgen_add_entity` でエンティティを追加できますが、バニラのモブを調べたり書き換えたりすることはできません。バニラのスポーンは引き続き照明計算の後に行われ、プロバイダーのエンティティには通常の ID とシードが使われます。リプレイは記録されたスポーンの判断とエンティティを使います。

ステージのマスクでは、サーフェスルールとカービングは単一の `surface_and_carvers` ステージです。バニラは両方の処理を織り交ぜるため、個別に取得することはできません。バニラに処理を渡すだけのラッパーは、バニラと完全に同じチャンクを生成する必要があります。

現在、スポーン位置の選択と構造物の検索は置き換えのみ対応しています。ラップ用のマスクにいずれかを含めると `bad_argument` が返ります。

`structure_starts` の置き換えは、保存形式の構造物の開始データを NBT リストにして `invocation_output` で返します。無効な開始データが一つでもあれば、結果全体を破棄して警告を出します。明示的に要求された場合に限りバニラに委ねます。リプレイはプロバイダーを呼び出さず記録済みの出力を使い、保存したワールドから開始データを変更せずに読み込みます。

呼び出しは複数のワーカースレッドで同時に実行されるため、プロバイダーは呼び出し間で状態を保持してはいけません。チャンクに必要なものはすべて、ステージ、シード、チャンク自身のセクションから得られます。失敗またはフォールトした呼び出しは、プラグインのフォールト上限に数えられます。そのチャンクは送信も保存もされず、サーバーがもう一度要求します。下位の呼び出しの失敗をラッパーが無視した場合も同じです。

プラグインが無効になると、正常に動くプラグインでサーバーを再起動するまで、そのプラグインが生成を担当するディメンションでは新しいチャンクが生成されません。次の取得やバニラが代わりに生成すると、ワールドの残りの部分と合わなくなるためです。保存済みのチャンクは引き続き読み込まれます。

ワールドは、各ディメンションを生成するプラグインとそのバージョン、実行順を、フォルダー内の `data/calcite/generators.dat` に記録します。サーバーは最初のチャンクを生成する前にこのファイルを保存し、起動のたびに比較します。プラグインがなくなった、生成する部分が減った、バージョンが変わった、実行順が変わった場合は、新しいチャンクが保存済みのチャンクと合わないことがあるため警告します。ワールドにとって新しいプラグインは追加されます。すでにワールドの一部を生成したプラグインを置き換えるものであれば、優先度に関係なく元のプラグインが生成を続けます。切り替えるには、新しいプラグインを `plugins/overrides.toml` で固定してください。ファイルが破損している場合、バックアップを戻すか削除するまでサーバーは起動しません。プラグインが生成しないワールドには、このファイルはありません。

サーバーを起動せずにジェネレーターの地形を描画する方法と、毎回同じチャンクを作るか確認する方法は、[ワールドとジェネレーターの地図](../guide/maps.md)にあります。

## 実行中のプラグインで生成する {#in-the-running-plugin}

プロバイダーはプラグインのコピーで実行されるため、プラグインがメモリーに持っているものを知りません。Java から変換したプラグインのように、ジェネレーターが実行中のプラグインのオブジェクトである場合は、[`world_open`](worlds-and-blocks.md) でワールドを開き、自分で生成する段階を `made` に指定します。するとチャンクワーカーはプラグインを待ちます。

| 呼び出し | 戻り値 | 規則とエラー |
| --- | --- | --- |
| `terrain_next()` | 待っている次のチャンクの NBT コンパウンド。`id`、ワールドの `name`、`x`、`z`、`stage`、`min_y`、`height`、現時点の `biomes` を持ち、バニラがすでに一部を生成していれば `blocks` もあります。 | 待っているチャンクがなければ `not_found`。 |
| `terrain_make(id, blocks, biomes, again)` | なし。 | ブロックとバイオームは、[リファレンス](api/world.md) の形式でセクションごとに並べます。変えない場合は空にします。`again` がなければ、ワールドのほかのチャンクについてこの段階は求められません。ワールドに合わないブロックやバイオームでは `bad_argument` になり、チャンクは待ったままです。 |

`"terrain_wanted"` は、チャンクが待っていることを知らせます。サーバーのスレッドで実行され、その間ティックを止めるので、いくつか生成したら戻ってください。まだ待っているチャンクがあれば、サーバーがすぐにまた求めます。`without` にはバニラが生成しないものを指定します。1 はノイズ、2 は地表、4 は洞窟、8 は地物と構造物を形作るブロック、16 はチャンクと一緒に現れるモブです。

`chunk_load` は、同じプラグインを待っているチャンクを待てないため 0 を返します。待っているものを生成してから、もう一度読み込んでください。その生成も待ち時間として扱われ、プラグインの予算には数えません。ただし、1 つのチャンクに 1 回の呼び出しの上限より長くかけることはできません。1 ティックで待つのは合計 15 秒までです。サーバーの最初のティックより前には、この制限はありません。

これができるのは WASM プラグインだけで、ネイティブプラグインは `unsupported` を受け取ります。`made` も `without` も保存されないので、ワールドを開くたびに指定してください。

## ワーカーキャッシュ {#worker-cache}

ロード時に `provider_claim_ops(claim, 9)` で `init` (3) を、マスク `25` で `init` と `shutdown` (4) を有効にします。チャンクの取得にだけ適用され、スポーン位置と構造物の検索は変わりません。`init` は生のシード、最小 Y、高さ、ワールド ID を受け取ります。`invocation_output` で最大 64 KiB を返します。ステージは `invocation_input` の操作 ID の後ろからバイト列を読みます。ホストは取得とワーカーコピーごとに不変のキャッシュを保持します。

同じ入力から同じバイト列を生成してください。ネイティブのグローバル変数や WASM メモリに状態を保持しないでください。フックにはチャンク、ステージの乱数源、サーバーの時計はありません。アイドル後にはキャッシュが再構築されることがあります。正常にコピーを破棄するとき、`shutdown` はそのバイト列を受け取ります。リプレイは記録済みの地形を読み、フックを実行しません。

## 地物タイプ {#feature-types}

`"feature"` プロバイダーは、プラグイン独自の地物タイプ（バニラの `Feature`）です。クレームのターゲットはタイプの ID です。プラグインやワールドのデータパックの `worldgen/feature` ファイルでその `type` を指定でき、プラグインが必要とするほかの内容も入れられます。配置済み地物、バイオーム、`/place feature` は、ほかのタイプと同じように使います。

```calx
@override("feature", target: "slab:pillar", replace: true)
pub fn pillar(ctx: WorldgenCtx, _op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let (x, y, z) = (i32_le(input, 4), i32_le(input, 8), i32_le(input, 12))
    var rows = List<u8>()
    for up in 0..1 + try ctx.worldgen_random_next(2) {
        put_i32_le(mut rows, x)
        put_i32_le(mut rows, y + up)
        put_i32_le(mut rows, z)
        put_u32_le(mut rows, STONE)
    }
    try ctx.worldgen_blocks_write(rows)
    return [1]
}
```

`providers` 権限と `replace: true` が必要です。`provider_claim` は、`*` やラップには `bad_argument`、バニラのタイプには `unsupported`、同じタイプへの 2 つ目のクレームには `conflict` で失敗します。2 つのプラグインがクレームしたタイプは、優先度が最も高いものに渡ります。

入力は、操作 ID、原点の X、Y、Z、ワールドの最も低い Y とその高さ（どれも 4 バイトのリトルエンディアンの数値）、続いて JSON 形式の地物のファイルです。1 バイトで応答し、地物が何かを置いたときは 1 にします。置かなかったときは、`/place feature` が失敗を伝えます。

使える呼び出しは `worldgen_random_next`、`worldgen_height`、`worldgen_blocks_read`、`worldgen_blocks_write` です。これらはこの呼び出しの中でだけ使えます。チャンクのステージでは `wrong_phase` で失敗し、チャンクのステージの呼び出しもここでは同じです。乱数はバニラがその地物に渡すものなので、後に置かれるものは、いくつ引いたかで変わります。同じ入力には同じだけ引いてください。複数のチャンクがそれぞれのスレッドで同時に地物を置くので、呼び出しの間で状態を保持しないでください。

ビルド済みのネイティブライブラリでも地物タイプを追加できます。サーバーは複数のスレッドから同時に呼び出すので、コードはそれに対応している必要があります。呼び出しが失敗すると、チャンクステージと同じように、そのチャンクは作られません。地物タイプを持つプラグインが無効になると、バイオームがそのタイプを使うかどうかにかかわらず、すべてのディメンションで新しいチャンクが生成されなくなります。

記録のリプレイでは、プラグインがもう一度呼び出されます。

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

`worldgen_sections_read()` と `worldgen_sections_write(bytes)` でステージ全体を転送できます。バッファーには正確に `height / 16` 個のリトルエンディアンの `ChunkSection` が最下段から順に並びます。変換には `ChunkSection.decode_all` と `ChunkSection.encode_all` を使います。読み取りには保留中の書き込みが含まれ、一括書き込みが拒否されても保留中のセクションは変わりません。

セクション、高さマップ、エンティティは、呼び出しが成功した場合だけ反映されます。

地物タイプが地物を置くとき：

| 呼び出し | 戻り値 | 規則とエラー |
| --- | --- | --- |
| `worldgen_random_next(bits)` | 地物の乱数の次の `bits` ビット、`BitRandomSource.next`。 | ビット数が 1 から 32 でなければ `bad_argument`。 |
| `worldgen_height(heightmap, x, z)` | その列で高さマップが数える最も高いブロックの 1 つ上、`getHeight`。 | 存在しない高さマップには `bad_argument`。装飾中のチャンクを囲む 3×3 チャンクの外では `out_of_region`。 |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | 箱の中のステート。それぞれリトルエンディアンの `u32` で、Y、Z、X の順に並びます。地物が書き込めない場所は最大の `u32` です。 | 1 辺が 33 ブロックを超えると `bad_argument`。 |
| `worldgen_blocks_write(blocks)` | なし。鉱石と同じようにステートを置きます。高さマップや隣のブロックは変わらず、ブロックエンティティも作られません。 | 1 ブロックにつき 1 行：X、Y、Z、ステート。地物が書き込めない場所では `out_of_region`。 |

`world_name` もワールド生成の呼び出し内で使え、`StageInfo` のワールドについて返します。

リファレンス（英語）：[ワールド生成](../../../../../docs/plugins/api/worldgen.md)、[`"worldgen"` と `"feature"` のプロバイダー](../../../../../docs/plugins/api/providers.md)。
