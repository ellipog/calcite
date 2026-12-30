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

**`complete` (1.132)**. プラグインが 1 つの `--render-generator` と `--check-generator` でのみ利用できます。サーバーでは利用できません。空気からバイオームと地物を含む独立したチャンクを生成します。高さマップは Calcite が計算します。ツールはバニラの初期スポーンを省略し、生成器が提供したエンティティを比較します。`complete` には `complete_worldgen`、置換モード、特定のディメンション、他のビットを含まないマスク 512 が必要です。ワイルドカードを含め、同じディメンションの他のチャンクステージの申請と、地物タイプの申請は `conflict` になります。スポーン位置（128）と構造物の検索（256）は、それぞれ別の申請で併用できます。

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

稼働中のサーバーではこの申請が `unsupported` で失敗し、プラグインは読み込まれません。ツール専用のプラグインで使ってください。公開するプラグインをプレビューするには、[いつ実行されるか](#when-it-runs) のように手動で登録し、`has_feature(FEATURE_COMPLETE_WORLDGEN)` が true のときは 512、それ以外では通常のステージを申請します。

省略した空気のセクションには登録済みのバイオーム ID を 16 個、`4 * quart_z + quart_x` の順に並べ、`calcite.complete_chunk.biome_plane(columns)` を返します。書き込んだセクションは独自の ID 64 個を使います。失敗時や平面が不正な場合はすべての書き込みを破棄します。順序や再試行で結果が変わらないようにしてください。チャンクの境界を越えて書き込まないでください。チャンク全体で 1 ステージ分の時間予算（既定では 500 ms）を使います。

## 実行される条件 {#when-it-runs}

ネイティブライブラリは、自分でビルドしたものでも、サーバーがビルドしたものでも地形を生成できます。ビルド済みのものに必要なのは、ほかのビルド済みネイティブライブラリと同じく、`require-trusted-plugins=true` のときに ID を `trusted-plugins` に登録することだけです。サーバーにソースからビルドさせるには、`compile-source-plugins=true` を設定し、ID を `trusted-source-plugins` に登録します。WASM プロバイダーには、これらの設定は必要ありません。Calcite 1.0 と 1.1 では、ビルド済みのネイティブライブラリで地形を生成できません。記録には確定した地形が保存され、リプレイはプロバイダーを呼び出さずにその結果を読み込みます。

この機能がないと `provider_claim` は `unsupported` で失敗し、プラグインは読み込まれません。`@override` は機能の有無にかかわらずプラグインの読み込み中に取得を行うため、省略可能にしたいプロバイダーには独自の登録が必要です。1 つの方法は、プロバイダーを別のプラグインに分けることです。プラグインを 1 つのままにするなら、`Part` を自分で実装し、その `part_target` から `has_feature(FEATURE_WORLDGEN)` が真のときだけ生成されたプロバイダーの `part_target` を呼び出し、`part_call` をそれに転送します。

`initial_mobs` のラッパーは、バニラのスポーンを維持または抑止し、`worldgen_add_entity` でエンティティを追加できますが、バニラのモブを調べたり書き換えたりすることはできません。バニラのスポーンは引き続き照明計算の後に行われ、プロバイダーのエンティティには通常の ID とシードが使われます。リプレイは記録されたスポーンの判断とエンティティを使います。

ステージのマスクでは、サーフェスルールとカービングは単一の `surface_and_carvers` ステージです。バニラは両方の処理を織り交ぜるため、個別に取得することはできません。バニラに処理を渡すだけのラッパーは、バニラと完全に同じチャンクを生成する必要があります。

スーパーフラットとデバッグのワールドでも、これらのステージは実行されます。そこで `terrain` のラッパーが受け取るのはフラットの層、デバッグワールドでは空気です。バニラの `surface_and_carvers` は何も変更しません。

現在、スポーン位置の選択と構造物の検索は置き換えのみ対応しています。ラップ用のマスクにいずれかを含めると `bad_argument` が返ります。

`structure_starts` の置き換えは、保存形式の構造物の開始データを NBT リストにして `invocation_output` で返します。無効な開始データが一つでもあれば、結果全体を破棄して警告を出します。明示的に要求された場合に限りバニラに委ねます。リプレイはプロバイダーを呼び出さず記録済みの出力を使い、保存したワールドから開始データを変更せずに読み込みます。

配置前に一部の開始データを取り除くには、`stages: 1` でこの段階だけをラップします。この例では `Prune.call_next` で次の層から開始データを取得し、廃坑以外の構造物を残します。開始データはこのチャンクでの生成計画を表すもので、ブロックの配置が済んだことを示すものではありません。

`/locate`、探検家の地図、エンダーアイ、イルカはこのフィルターを考慮しません。実際には生成されない構造物の開始位置を示すことがあります。

```calx
import calcite.{AbiError, STATUS_BUDGET_EXCEEDED, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.structure_filter.{StructureFilter}

@plugin(id: "cutstarts", api: "1.98")
pub struct Cutstarts {
    prune: Prune
}

@override("worldgen", target: "minecraft:overworld", stages: 1)
pub fn prune(ctx: WorldgenCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    let data = try Prune.call_next(ctx, op, input)
    let starts = match StructureFilter.read(stage, data.copy()) {
        ok(value) => value,
        err(e) => {
            if e.code == STATUS_BUDGET_EXCEEDED { return data }
            fail e
        },
    }
    return starts.retain(|start| start.structure != "minecraft:mineshaft")
}
```

`StructureFilter.read` は、名前空間付きの ID、現在のチャンクの座標、空でないピースのリストを含む単独の NBT を受け取ります。各ピースの `BB` 配列には 6 個の整数座標を正しい順序で指定します。形式が不正な項目や重複した項目、コンテナの入れ子が 64 段を超えるデータは拒否されます。エンコード後のサイズとサーバーが算出する NBT のサイズのどちらにも 2 MiB の上限があります。レジストリやテンプレートへの参照は引き続きサーバーが確認します。

エンコード後のサイズか、サーバーが算出する NBT のサイズのどちらかが 2 MiB を超えると、SDK は `STATUS_BUDGET_EXCEEDED` を返します。コンテナの入れ子が 64 段を超えた場合も同じステータスが返ります。この例ではチャンク全体のフィルタリングを省略し、次の層から受け取ったバイト列をそのまま返します。これによりすべての開始データが保持され、生成が続きます。それ以外のエラーではプロバイダーの呼び出しが失敗します。

`len` と `get` で、構造物の ID、チャンクの座標、参照数、各ピースの ID と両端を含む境界を読み取れます。`retain` は残す開始データの順序とバイト列を未知のフィールドも含めて維持します。すべて残すと元のバイト列が返り、すべて取り除くとエンコード済みの空リストが返ります。空のバイトバッファを返すと次の層の結果が再利用されます。

呼び出しは複数のワーカースレッドで同時に実行されるため、プロバイダーは呼び出し間で状態を保持してはいけません。チャンクに必要なものはすべて、ステージ、シード、チャンク自身のセクションから得られます。失敗またはフォールトした呼び出しは、プラグインのフォールト上限に数えられます。そのチャンクは送信も保存もされず、サーバーがもう一度要求します。下位の呼び出しの失敗をラッパーが無視した場合も同じです。

プラグインが無効になると、正常に動くプラグインでサーバーを再起動するまで、そのプラグインが生成を担当するディメンションでは新しいチャンクが生成されません。次の取得やバニラが代わりに生成すると、ワールドの残りの部分と合わなくなるためです。保存済みのチャンクは引き続き読み込まれます。

ワールドは、各ディメンションを生成するプラグインとそのバージョン、実行順を、フォルダー内の `data/calcite/generators.dat` に記録します。サーバーは最初のチャンクを保存する前にこのファイルを保存し、起動のたびに比較します。ワールドにとって新しいプラグインは追加されます。すでにワールドの一部を生成したプラグインを置き換えるものであれば、優先度に関係なく元のプラグインが生成を続けます。プラグインが生成しないワールドには、このファイルはありません。

新しいチャンクが保存済みのチャンクと合わない可能性がある場合、サーバーは起動しません。ファイルにあるプラグインがない、生成する部分が減った、実行順が変わった、記録されたバージョンを引き継がないバージョンになった、または `plugins/overrides.toml` が別のプラグインを選んでいる場合です。ラッパーも同じです。サーバーの稼働中にプラグインがそのようなワールドを開いた場合は、そのワールドだけが閉じたままになります。

現在インストールされているプラグインで続けるには、ワールドの `data/calcite/` フォルダーに `clear-generators` という名前の空のファイルを置いてサーバーを起動してください。すべてのディメンションの一覧が消去され、そのファイルは削除され、以前の一覧は新しい一覧の隣に残ります。別のジェネレーターに切り替えるとき、ラッパーを外すとき、バックアップのない破損した一覧で起動するときに必要です。

新しいバージョンが同じシードから同じチャンクを作る場合は、引き継ぐバージョンを `plugin.toml` に書いてください。

```toml
[worldgen]
continues = ">=1.4, <2"
```

これがないと、古いバージョンが生成したワールドは新しいバージョンでは起動せず、サーバーのフォルダーに古いバージョンを必要とするワールドがあれば、`/plugin update` と `/update --plugins` はその更新を見送ります。古いバージョンに戻すことも変更とみなされます。`/plugin rollback` の後は、古いバージョンが新しいバージョンを指定しているか、一覧を消去する必要があります。

生成するチャンクを変える設定がプラグインにある場合は、ワールドに保存させてください。読み込み時に `worldgen_config_offer(dimension, config)` で、生成するディメンションごとに独自の形式で最大 64 KiB の設定を提示します。名前を挙げないディメンションには `*` を指定します。ワールド生成の各呼び出しでは `worldgen_config()` で読み取ります。ワールドは、プラグインがディメンションを初めて生成したときの設定を同じファイルに保存します。すべてのディメンションとプラグインを合わせて最大 8 MiB まで保存します。サーバーの実行中に開くワールドは、その設定によって上限を超える場合、閉じたままになります。

後からプラグインの設定を変えても、新しいチャンクが合うように、そのワールドは保存済みの設定を使い続け、起動のたびにログで知らせます。上記の方法で一覧を消去すると、新しい設定に切り替わります。サーバーはバイト列を比較するため、同じ設定には同じバイト列を提示してください。プラグインの新しいバージョンには、古いバージョンが提示した設定が渡されます。`continues` には、その設定を読み取れるバージョンだけを指定してください。

木が隣のチャンクにまで伸びると、後でそこに生えるものが変わることがあります。こうした変更を決まった順序で再現するには、`calcite.population` (API 1.46 以降) を使います。`population_config(x, z, width, depth, origins)` を `worldgen_config_offer` に渡します。最初の 4 つの数値で、繰り返すウィンドウのグリッドをチャンク単位で決めます。生成物を配置する各チャンク (起点) は、ウィンドウ内の最小の X と Z からの相対座標で 1 回ずつ指定します。必要なら外周 1 チャンクの起点も含めます。

呼び出しごとに `for_stage(ctx)` でウィンドウを取得し、独自の地形と乱数生成器を持つ新しい `Populator` を `window.run(terrain)` に渡します。保存した順序で起点ごとに、チャンクの絶対座標を使って `populate` が呼ばれます。成功したら要求されたチャンクだけを書き込みます。`worldgen_seed()` はチャンクごとに異なるため、乱数のシードは `worldgen_raw_seed()` とウィンドウの `x` と `z` から作ります。`worldgen_raw_seed()` だけでは、どのウィンドウも同じ見た目になります。要求のたびにウィンドウ全体を処理し直すため、ウィンドウは小さく保ちます。プレイヤーの移動経路は順序に影響しません。

変更は他のウィンドウには伝わらないため、ウィンドウの端をまたぐ生成物はそこで途切れることがあります。外周の起点でも、その起点が属するウィンドウと同じ結果にするには、起点ごとに `worldgen_raw_seed()` とその起点のチャンク座標からシードを作り、ほかの起点が書き込んだ内容に依存しないようにします。

サーバーを起動せずにジェネレーターの地形を描画する方法と、毎回同じチャンクを作るか確認する方法は、[ワールドとジェネレーターの地図](../guide/maps.md)にあります。

## ノイズ {#noise}

`calcite.noise` は、丘や洞窟、鉱脈に使えるなめらかでランダムな形を作ります。次のジェネレーターは、4 層のシンプレックスノイズで石の丘を作ります。

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.noise.{Scale, Simplex}

@plugin(id: "hills")
pub struct Hills {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// Hills up to 30 blocks above or below Y 64.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    var hills = try Simplex.octaves(try ctx.worldgen_raw_seed(), 4)
    hills.scale = Scale.all(1.0 / 200.0)
    var heights = List<i32>()
    for i in 0..256 {
        let x = f64(stage.chunk_x * 16 + i % 16)
        let z = f64(stage.chunk_z * 16 + i / 16)
        let hill = hills.at2(x, z, frequency: 2.0, amplitude: 0.5, normalized: true)
        heights.push(i32.saturate(64.0 + 30.0 * hill))
    }
    for y in stage.min_y / 16..6 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 {
            if y * 16 + i32.wrap(i / 256) < heights[i % 256] { section.states[i] = STONE }
        }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

ノイズは 2 種類あります。シンプレックスノイズは細かく急な形に、パーリンノイズは広くなだらかな形になります。値は -1 から 1 ですが、パーリンノイズはどちらの端も 0.04 まで超えることがあります。`Simplex.seeded(seed)` と `Perlin.seeded(seed)` は、それぞれ 1 つのノイズです。`at1` から `at3` は、1 から 3 個の座標で表す点の値を読み取ります。シンプレックスノイズには `at4` もあります。

`octaves` は最大 1024 個の別々のノイズを重ねます。それより多いと `bad_argument` で失敗します。最初の層はそのままの重みで数えます。その後の各層は、前の層に比べて周波数が `frequency` 倍、重みが `amplitude` 倍になります。`normalized` は合計を重みの合計で割り、1 つのノイズと同じ範囲に収めます。使わない場合、`amplitude: 0.5` の 4 層ではその範囲の 1.875 倍に達することがあります。`scale` は座標に掛けられ、座標ごとに別の値を指定できます。1/200 なら、いちばん大きな丘どうしの間隔は約 200 ブロックです。スケールを掛けた後の座標は、最後の層でも 0 から 20 億以内に収めてください。それを超えると、値が極端に大きくなることがあります。

シードと座標が同じなら、どのチャンクでも同じ値になります。サーバーの乱数は使いません。シードには `worldgen_raw_seed()` を使ってください。`worldgen_seed()` はチャンクごとに異なるため、チャンクの境目ごとに地形が途切れてしまいます。洞窟には `seed.wrapping_add(1)` を使うなど、形ごとに別のシードを使います。`unseeded()` は、シードのいらない固定のノイズです。`Octaves<Perlin> { layers: [one; 4] }` のように同じノイズを何度も重ねたり、`Noise` を実装した独自の型を重ねたりすることもできます。バニラ自身の地形ノイズには [`worldgen_density`](#calls) を使います。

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
| `worldgen_config()` | 生成中のワールドに使うプラグインの設定。ワールドが保存している設定か、`worldgen_config_offer` で提示した設定です。 | なければ空です。 |
| `worldgen_section_read(section_y)` | `ChunkSection`：インデックス `(y * 16 + z) * 16 + x` の 4096 個のブロックステート ID、64 個のバイオーム ID、空気以外のブロック数。`section_y` はセクションのインデックスで、ブロックの Y 座標を 16 で割った値です。 | ワールド外のセクションは `bad_argument`。 |
| `worldgen_section_write(section_y, section)` | なし。ホストが `non_air` を数え直します。 | ワールド外のセクション、または不明なステート ID やバイオーム ID は `bad_argument`。`states` や `biomes` の長さが誤っている場合、または `reserved` が 0 でない場合は `bad_layout`。`initial_mobs` では `wrong_phase`。 |
| `worldgen_heightmap_write(heightmap, heights)` | なし。 | 最初の空きブロックの高さを `z * 16 + x` 順に並べた、リトルエンディアンの `i32` 256 個です。範囲は `min_y` 以上 `min_y + height` 以下です。存在しない高さマップ、またはその範囲外の高さは `bad_argument`。`heights` が 1024 バイトでない場合は `bad_layout`。`initial_mobs`, `complete` では `wrong_phase`。 |
| `worldgen_add_entity(kind, at, nbt)` | なし。 | 座標はチャンク内に限ります。追加 NBT は空か、乗客を含まない名前なしのコンパウンドです。種類と座標はホストが設定します。座標が有限でない場合やワールドの限界を超える場合、空でない NBT が 1 つのコンパウンドでない場合、または NBT に `Passengers` がある場合は `bad_argument`。座標がチャンク外、またはワールドの上や下なら `out_of_region`。ハンドルがエンティティタイプでない場合は `bad_handle`。NBT が壊れている場合は `bad_layout`。 |
| `worldgen_add_block_entity(pos, nbt)` | なし。 | 既知のブロックエンティティの `id` を持つ名前なしのコンパウンドです。ホストは指定座標を使い、完成した地形のその座標に対応するブロックがある場合だけ保持します。NBT が壊れている場合は `bad_layout`。NBT が 1 つのコンパウンドでない場合、または `id` がない、識別子でない、既知のブロックエンティティを指さない場合は `bad_argument`。座標がチャンク外、またはワールドの上や下なら `out_of_region`。`initial_mobs` では `wrong_phase`。 |
| `worldgen_density(function, x, y, z)` | ブロック位置での密度。 | ステージ内で `id_resolve` を使い、`REGISTRY_DENSITY_FUNCTION` から関数を解決します。サンプリングは生成中のディメンションのシードとデータパックを使い、ステージの乱数を消費しません。ハンドルが密度関数レジストリのエントリでない場合は `bad_handle`。ステージに密度ソースがない場合は `wrong_phase`。サンプリングに失敗した場合は `bad_argument`。 |

`worldgen_sections_read()` と `worldgen_sections_write(bytes)` でステージ全体を転送できます。バッファーには正確に `height / 16` 個のリトルエンディアンの `ChunkSection` が最下段から順に並びます。変換には `ChunkSection.decode_all` と `ChunkSection.encode_all` を使います。読み取りには保留中の書き込みが含まれ、一括書き込みが拒否されても保留中のセクションは変わりません。`bytes` が `height / 16` 個のレコードでない場合、またはレコードの `reserved` が 0 でない場合は `bad_layout`。不明なステート ID やバイオーム ID は `bad_argument`。`initial_mobs` では `wrong_phase`。

セクション、高さマップ、エンティティは、呼び出しが成功した場合だけ反映されます。

地物タイプが地物を置くとき：

| 呼び出し | 戻り値 | 規則とエラー |
| --- | --- | --- |
| `worldgen_random_next(bits)` | 地物の乱数の次の `bits` ビット、`BitRandomSource.next`。 | ビット数が 1 から 32 でなければ `bad_argument`。 |
| `worldgen_height(heightmap, x, z)` | その列で高さマップが数える最も高いブロックの 1 つ上、`getHeight`。 | 存在しない高さマップには `bad_argument`。装飾中のチャンクを囲む 3×3 チャンクの外では `out_of_region`。 |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | 箱の中のステート。それぞれリトルエンディアンの `u32` で、Y、Z、X の順に並びます。地物が書き込めない場所は最大の `u32` です。 | 角の指定が逆の箱、または 1 辺が 33 ブロックを超える箱は `bad_argument`。 |
| `worldgen_blocks_write(blocks)` | なし。鉱石と同じようにステートを置きます。高さマップや隣のブロックは変わらず、ブロックエンティティも作られません。 | 1 ブロックにつき 1 行：X、Y、Z、ステート。バイト数が 16 バイトの整数倍でない場合は `bad_layout`。未知のブロックステートを含む行は `bad_argument`。地物が書き込めない場所では `out_of_region`。 |

`world_name` もワールド生成の呼び出し内で使え、`StageInfo` のワールドについて返します。[ブロックの性質](worlds-and-blocks.md#what-a-block-is-like)にある `block_info`、`block_shape` も使えます。ただし `init` と `shutdown` では `wrong_phase` を返します。

リファレンス（英語）：[ワールド生成](../../../../../docs/plugins/api/worldgen.md)、[`"worldgen"` と `"feature"` のプロバイダー](../../../../../docs/plugins/api/providers.md)。
