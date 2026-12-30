---
title: ホストの呼び出し
description: すべてのプラグインが使う呼び出し：ログ出力、呼び出しの入力と出力、ゲーム内時間、乱数、名前空間付き ID、テキスト。
---

# ホストの呼び出し

各コンテキストには、そのスコープが受け付ける呼び出しだけがあります。表には、呼び出しがないスコープと、あるスコープの中で失敗する場合を記載しています。それぞれ関数と同じ名前のコンテキストのメソッドです（`ctx.server_tick()`、`ctx.id_resolve(...)`）。

## 例 {#example}

グローバルインスタンスが 1 分ごとにゲーム内時間とオンラインのプレイヤー数をログに出力し、プラグイン専用の乱数ストリームを使ってプレイヤーを 1 人ランダムに選びます。

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, Player, REGISTRY_ITEM}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    let tick = try ctx.server_tick()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} online at tick {tick}")
    if players.is_empty() {
        return
    }
    let pick = try ctx.random_u64()
    let lucky = players[usize.wrap(pick % u64(players.len()))].player
    let name = try ctx.player_name(Player { raw: lucky })
    let prize = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:cake"))
    let item = try ctx.id_name(prize)
    try ctx.log(LOG_LEVEL_INFO, "{name} wins {item}")
}
```

`random_u64` はホストが決定的にシードを与えるストリームから読み取るため、`--replay` でも同じプレイヤーが選ばれます。ゲームに影響する処理には、システムの乱数ではなくこれを使ってください。

## コア {#core}

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `abi_version` | ホストの ABI バージョン（`major << 16 \| minor`）。 | |
| `has_feature` | ホストが `FEATURE_ASYNC_IO` などの機能を提供しているかどうか。 | |
| `has_capability` | プラグインに `CAP_FILES` などの権限が付与されているかどうか。 | |
| `plugin_limits` | プラグインが使えるメモリと、1 回の呼び出しで使えるスタックの量。どちらもバイト単位です。ネイティブプラグインではスタックは 0 です。 | |
| `late_mark` | 呼び出しが時間を使い切ると、サーバーがプラグインのメモリの数に印を付けるようにします。プラグインは自分でその呼び出しを終わらせられます。`hold_tick` を持つ、Paper 用に作られた WebAssembly プラグイン用です。 | ほかのプラグインでは `unsupported`。 |
| `last_error` | このハンドラー内で最後に失敗した呼び出しの失敗理由を表す文章。なければ空文字列。 | |
| `log` | `LOG_LEVEL_*` のレベルで、プラグインの ID の下にサーバーログへ 1 行書き込みます。 | 1 つのハンドラーで 128 行または 64 KiB を超えると `budget_exceeded`。 |
| `console_send` | メッセージを色も含めてそのままコンソールに書き込みます。プラグインの ID は付きません。ログファイルにはテキストだけが残ります。コマンドへの返答には `command_reply` を使います。 | `log` と同じ。テキストコンポーネントでなければ `bad_argument`。 |
| `plugin_id` | `plugin.toml` に書かれたプラグインの ID。 | |
| `invocation_input` | ホストがこの呼び出しに渡したバイト列。属性が代わりに読み取ります。 | |
| `invocation_output` | プロバイダー操作の応答など、この呼び出しの結果を設定します。属性が代わりに設定します。 | |
| `scratch_read` | プラグインの唯一のスクラッチバッファ（SDK が読み込み時に公開するターゲット表）の一部。読み取り専用で、プラグインがアンロードされるまで保持されます。SDK が読み取ります。 | ほかのバッファに対しては `bad_handle`。 |
| `scratch_free` | ハンドラーの終了前にスクラッチバッファを解放します。 | |
| `take_result` | 呼び出しに渡されたバッファより長かった結果。SDK がこれを呼び出してバッファを拡張します。 | 保持されているものがなければ `not_found`。 |

## 時間と乱数 {#time-and-randomness}

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `server_tick` | ワールド作成からのティック数（バニラのゲーム内時間）。 | ワールド生成ワーカーでは `unsupported`。 |
| `server_now_millis` | Unix エポックからのミリ秒。ティックの開始時に 1 回読み取って記録するため、そのティック内のすべての呼び出し元が同じ時刻を得ます。ワールド生成では使えません。 | |
| `server_time_zone` | サーバーのマシンのタイムゾーン。`Europe/Oslo` のような tz データベースの名前です。マシンから分からない場合は `UTC` です。 | |
| `server_players` | ティック開始時点でオンラインの各プレイヤーの `PlayerInfo`。順序は固定です。ワールド生成では使えません。 | 読み込み中など、ホストにプレイヤーディレクトリがない場合は `wrong_phase`。 |
| `server_broadcast` | オンラインの全プレイヤー、または指定の権限を持つプレイヤー宛てのシステムメッセージをキューに入れます。既定ではコンソールにも送信します。region、global、server スコープで使えます。 | バイト列がテキストコンポーネントでないか、メッセージが 1 MiB を超えるか、パーミッションが有効なノードでなければ `bad_argument`。呼び出しがエフェクトバイトを使い切ると `budget_exceeded`。`plugin_broadcast` の処理中はハンドラーが呼び出したサービス内でも `denied`。 |
| `server_protocol` | サーバーが使うプロトコルバージョン。 | |
| `server_game_version` | `26.4.1` などの Minecraft バージョン。 | |
| `server_build` | サーバーのリリースチャンネル、バージョン、任意のビルド情報を取得します。 | |
| `server_plugins` | 有効なプラグインを読み込み順に 1 行 1 組の `id version` で返します。ビルドメタデータは省きます。ワールド生成中は使えません。`messaging` が必要です。 | 1 MiB を超えると `budget_exceeded`。 |
| `server_data_version` | ゲームが保存データの形式に付けている番号。バージョンごとに増え、26.4.1 では 5141 です。 | |
| `server_data_packs` | サーバーが見つけたデータパックと、そのうち有効なもの。NBTです。`refresh`を指定すると先に探し直します。それができるのはサーバースコープだけです。 | ほかのスコープで`refresh`を指定すると`wrong_scope`、サーバーの準備ができていない間は`wrong_phase`。 |
| `plugin_description` | `messaging` で宣言された API バージョン、表示名、依存関係を読みます。 | 無効な ID には `bad_argument`、プラグインが存在しないか無効な場合には `not_found` を返します。 |
| `random_u64` | このリージョン、グローバルインスタンス、またはこのチャンクステージにおける、プラグイン専用ストリームからの 64 ビット。net スコープでは使えません。 | |
| `random_bytes` | 同じストリームからの `len` バイト。net スコープでは使えません。 | 65,536 バイトを超えると `bad_argument`。 |

`calcite.plugins` の `PluginList` は呼び出した時点の一覧を読みます。`entries` は順序を保ち、`enabled` は ID の完全一致を調べ、該当するプラグインがなければ `version` は `none` を返します。`on_load` の時点では `plugin_id` で得た自身の ID に対応するバージョンはまだなく、再読み込み中なら旧版が見えます。置き換えに失敗すると旧版が引き続き動作します。`plugin_enabled` または `plugin_disabled` の後に一覧を読み直してください。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{PluginList}

pub fn enabled_version(ctx: GlobalCtx, id: String) -> String? ! AbiError {
    let active = try PluginList.decode(try ctx.server_plugins())
    return active.version(id)
}
```

`[soft-dependencies]` は互換性のあるプラグインが存在するときに読み込み順を決めます。一覧にあるプラグインがサービスを提供するとは限りません。バージョンの確認には `plugin_services` を使います。サービスを利用するときは `service_lookup` でハンドルを取得します。

`PluginDescription.lookup` はスナップショットを返します。`reloadable` はマニフェストの設定です。依存先は不在、バージョン不一致、一致のいずれかです。一致してもサービスのハンドルは取得できません。変更後は説明を再度取得します。`on_load` の中では、プラグインにはまだ以前の自分の説明が見え、初回の読み込みでは何も見えません。今後のバージョンで依存関係の状態が増えることがあり、その場合は `DependencyState.Other` として届きます。

`ServerBuild.read` に権限は不要です。`commit_time` はビルド元のコミットの日時、`base_time` は含まれる main の最新コミットの日時です。`pins_match` は宣言された API のメジャーバージョンと、指定があれば Minecraft のバージョンを照合します。権限と各呼び出しの対応状況は個別に確認してください。`channel` は `release`、`nightly`、`maintenance`、`custom`、`dev` のいずれかで、今後のバージョンで増えることがあります。ソースからビルドしたサーバーは `dev` で、タグ、コミット、日時はありません。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{DependencyState, PluginDescription, ServerBuild}

pub fn accepts_shop(ctx: GlobalCtx, id: String) -> bool ! AbiError {
    let plugin = try PluginDescription.lookup(ctx, id)
    let server = try ServerBuild.read(ctx)
    if not plugin.pins_match(server) { return false }
    let shop = plugin.dependency("shop") else return false
    return shop.soft and shop.state == DependencyState.Matched
}
```

依存関係は 128 件、バージョン比較は 512 回までです。調べるテキストと結果はそれぞれ 64 KiB が上限です。上限を超えると `budget_exceeded` を返します。`server_plugins` は引き続き使えます。

## ID とテキスト {#ids-and-text}

レジストリは `REGISTRY_*` 定数で指定します。サーバーのすべてのレジストリを扱える呼び出しでは、`minecraft:enchantment` のようなレジストリ自身の名前で指定します。`id_resolve` から得たハンドルはサーバーの実行中ずっと有効です。名前は読み込み時に解決し、ハンドルを保持してください。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `id_resolve` | レジストリ内の名前空間付き ID（`minecraft:stone` など）のハンドル。 | `not_found` |
| `id_name` | ハンドルの名前空間付き ID。 | `bad_handle` |
| `id_in_tag` | エントリがタグに含まれるかどうか（現在のデータパックの定義に基づく）。[`"feature"` コールバック](worldgen.md#feature-types)では配置地点のレジストリのスナップショットを使い、ブロックのみを調べます。タグが存在しない場合は `0` を返します。 | 無効なエントリは `bad_handle`、ロード中は `wrong_phase`。コールバック内ではブロック以外は `unsupported`。それ以外では `loot_table` と `dimension` は `unsupported`、不正なタグ ID は `bad_argument`、未知のタグは `not_found`。 |
| `entity_type_flags` | ある種類のエンティティを `/summon` でスポーンさせられるか、火に強いか、プレイヤーから離れてスポーンするか、ピースフルのワールドにいられるか。 | `not_found` |
| `registry_names` | 任意のレジストリ内の ID、またはそのタグの ID。 | `not_found` |
| `registry_read` | エンチャントなどのエントリについてデータパックのファイルに書かれている内容（NBT）。データパック独自のエントリも Minecraft のエントリも読めます。 | `not_found`。アイテムなど、ゲームがコードで定義しているものは `unsupported`。 |
| `tag_entries` | 任意のレジストリのタグに含まれる ID（現在のデータパックの定義に基づく）。 | `not_found` |
| `block_state_resolve` | コマンドと同じ書式で書いたブロックステート（`minecraft:oak_stairs[facing=east]` など）のランタイム ID。省略したプロパティはデフォルト値になります。 | 存在しないブロックには `not_found`。読めないテキストには `bad_argument`。ロード中、ステートがまだ与えられていないカスタムブロックには `wrong_phase`。 |
| `block_state_name` | すべてのプロパティを書き出したブロックステート（`minecraft:chest[facing=north,type=single,waterlogged=false]` など）。 | 最後のステートより後の ID には `bad_argument`。 |
| `text_parse` | `<green>Hi <bold>{name}` などのマークアップから作った、NBT 形式のテキストコンポーネント。`kit.Text.parse` がこれをラップしています。 | ワールド生成ワーカーでは `unsupported`。 |
| `text_plain` | コンポーネントのプレーンテキスト。翻訳は、サーバーのログと同じく英語になります。バニラにないキーでは、コンポーネントのフォールバック、またはキーそのものになります。起動時のプラグインの読み込み中は、バニラのテキストがまだ読み込まれていないため、翻訳は常にフォールバックかキーになります。 | バイト列がテキストコンポーネントでなければ `bad_argument`。ワールド生成ワーカーでは `unsupported`。 |

## ベクトルと直方体 {#vectors-and-boxes}

`calcite.geometry` を使うと、サーバーを呼び出さずに `Vec3`、`Location`、`Aabb` の値を使って計算できます。`rotate` の角度はラジアンです。`direction` はヨーとピッチを度単位で読み取ります。ワールドが異なる場合、`location_distance` は `none` を返します。

```calx
import calcite.{Aabb, Location}
import calcite.geometry.{RayHit, direction, position, ray_trace}

fn aim(eyes: Location, target: Aabb) -> RayHit? {
    return ray_trace(target, position(eyes), direction(eyes), 6.0)
}
```

`contains` は各座標が最小の面を含み、最大の面を含みません。`ray_trace` は射程内で最初に当たる面を返します。内側から始めると、外に出るときの面を返します。どの面にも当たらない場合や方向がゼロベクトルの場合は `none` を返します。判定の対象は指定した直方体だけです。途中にブロックがあっても光線は止まりません。`player_location` はプレイヤーの足元の位置なので、狙う前に `y` を目の高さまで上げてください。立っているプレイヤーなら 1.62 ブロックです。

`block_path(start, end, limit)` は、両端のブロックを含めてブロック単位で線分をたどります。座標が無効な場合やブロック数が `limit` を超える場合は `none` を返します。`for` でたどるか、`next()` で次の位置を取得します。`remaining()` は残りの数を返します。複数の面を同時に通過するときは Z、Y、X の順に進みます。面の上の点は、座標が大きい側のブロックに属します。そのため、`live_clip` が東、南、上の面に当たった位置を終点にすると、当たったブロックは含まれません。ブロックの読み取りもチャンクの読み込みも行いません。

## ワールド全体 {#the-whole-world}

プラグインの呼び出しは 1 つのリージョン内か、リージョンのないグローバルスコープで実行され、サーバーのほかの部分には[メッセージ](tasks-and-messages.md#messages)で届きます。変換した Bukkit プラグインのように、単一スレッドのサーバー向けに書かれたコードは、どの呼び出しからでも任意のプレイヤー、ブロック、エンティティに届く必要があります。その場合は `plugin.toml` で `whole_world` を要求します。

```toml
api_version = "1.20"
capabilities = ["commands", "events", "world_write", "whole_world"]
```

すると、イベント、コマンド、タスク、メッセージ、非同期結果、ダイアログ、コールバック、RPC メソッドはサーバースコープで実行され、`ServerCtx` を受け取ります。`ServerCtx` には `RegionCtx` と `GlobalCtx` の両方の呼び出しがあります。リファレンスに「このリージョン内」とあるところは、どのリージョンやワールドでもかまいません。ロード、アンロード、プロバイダー、サービスは通常のスコープのままです。これらの呼び出しは、どのリージョンもティックしていない間にサーバーのスレッドで実行され、その合間にリージョンはこれまでどおり並列にティックします。

```calx
import calcite.{AbiError, Location, Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "visit", name: "Visit", version: "0.1.0", api: "1.20")
pub struct VisitPlugin {
    visit: Visit
}

@command("visit")
pub fn visit(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can visit.")
    let entity = try ctx.player_entity(target)
    let there = try ctx.entity_snapshot(entity)
    let world = try ctx.entity_world(entity)
    try ctx.player_teleport(me, Location { world: world.raw, x: there.x, y: there.y, z: there.z, yaw: there.yaw, pitch: there.pitch })
    return Text.plain("Visiting {try ctx.player_name(target)} in {try ctx.world_name(world)}.")
}
```

呼び出しは自分が行った変更をすぐに読み取れます。移動したプレイヤーとエンティティの位置、設置したブロック、作成または削除したエンティティ、設定したアイテム、ゲームモード、能力、満腹度、経験値がその対象です。ダメージ、回復、エフェクト、ブロックエンティティのデータ、ハイトマップは、後の呼び出しで反映されます。ただし `whole_world` の呼び出しでは、高さの問い合わせにそれまでに設置したブロックが含まれます。ホストは、呼び出しが成功して戻ったあとに変更を適用し、プレイヤーは到着先のチャンクをロードしてからティックの終わりに移動させます。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `server_worlds` | ロード済みのワールドごとの `WorldInfo`。ハンドル、最も低い Y、高さを含みます。リージョンとグローバルのスコープでも使えます。 | ロード中は `wrong_phase`。 |
| `chunk_loaded` | 任意のワールドのチャンクがロード済みかどうか。リージョンとグローバルのスコープでも使えます。ロードされていないチャンクは [`terrain_request`](worlds-and-blocks.md) で要求でき、数ティック後に届きます。 | チャンク座標が -134217728 から 134217727 の範囲外なら `bad_argument`。ロードされていないワールドには `stale_handle`。 |
| `chunk_entities_loaded` | チャンクが完全に読み込まれ、エンティティの準備ができているかを返します。一時停止中のチャンクや空のチャンクでも準備ができている場合があります。この確認でチャンクをロードしたり、読み込みを開始したりすることはありません。どのワールドでも、リージョンとグローバルのスコープでも使えます。保存されたエンティティを読み込めないチャンクでは、ずっと false のままです。チャンクがロードされたままでもエンティティがいったん消えて読み直されることがあるため、確認と検索は同じ呼び出しの中で行ってください。 | チャンク座標が -134217728 から 134217727 の範囲外なら `bad_argument`。ロードされていないワールドには `stale_handle`。 |
| `entity_world` | エンティティがいるワールド。リージョンスコープでも使えます。 | `stale_handle` |
| `entity_by_uuid` | ロード済みのエンティティ、またはオンラインプレイヤーのエンティティを UUID で取得します。サーバースコープ専用です。 | `not_found` |
| `player_has_played` | プレイヤーが以前このサーバーに来たことがあるかどうか。net スコープでも使えます。 | |
| `players_known` | サーバーにセーブデータがある全員と、最後に保存された時刻。ファイル名を読むため、毎 tick は呼ばないでください。サーバースコープ専用です。 | |
| `chunk_load` | 戻る前にチャンクをロードし、なければ生成します。サーバーは待ちますが、プラグインの予算には数えません。エンティティのティックの途中など待てないときと、このティックがプラグインの[ファイル](data-and-config.md)とチャンクをすでに 15 秒待ったときは 0 です。チャンクは後のティックでロードされていることがあります。`world_write` が必要です。サーバースコープ専用です。 | ロードされていないワールドには `stale_handle`。ワールドの端を越えると `bad_argument`。 ネイティブプラグインでは、ロードされていないチャンクに `unsupported`。 |
| `chunks_load` | `chunk_load` と同じ方法で最大 4096 個のチャンクをロードし、新しいものは並行して生成します。その時点でロード済みの数を返します。 | `chunk_load` と同じ。ただしネイティブプラグインでは常に `unsupported`。それより多いと `budget_exceeded`。 |
| `world_uuid` | ワールド自身の UUID。再起動後も変わりません。ワールドのフォルダーに Bukkit の `uid.dat` があればその値です。リージョンとグローバルのスコープでも使えます。 | ロード中は `wrong_phase`。`stale_handle` |
| `player_op_level` | UUID で調べたオペレーターレベル。オンラインでなくても使え、それ以外の人は 0 です。リージョン、グローバル、net のスコープでも使えます。 | ロード中は `wrong_phase`。 |
| `player_sound`、`world_sound` | `/playsound` と同じ名前の書き方で、`SOUND_CATEGORY_*` のスライダーを指定して音を鳴らします。リージョンスコープでも使えます。 | ID でない名前や未知のスライダーには `bad_argument`。 |
| `player_sound_with`、`world_sound_with` | 対応するサウンド呼び出しの末尾に `SoundOptions` を追加します。`RegionCtx`、`ServerCtx`、`LiveCtx` で使えます。 | フラグ、範囲、未使用フィールドの値が無効な場合は `bad_argument`。 |
| `permission_check_default` | `permission_check` と同じですが、どのプラグインも登録していないノードには呼び出し側の既定値を使います。リージョン、グローバル、net のスコープでも使えます。 | プレイヤーのものでないハンドルは `bad_handle`。サーバーが知らないプレイヤーは `stale_handle`。6 を超える既定値は `bad_argument`。パーミッションプロバイダー自身のチェック内では `denied`。 |
| `server_online_mode`、`server_max_players`、`server_level_name` | `online-mode`、`max-players`、`level-name`。リージョン、グローバル、net のスコープでも使えます。 | ロード中は `wrong_phase`。 |
| `network_servers` | このサーバーが属する[ネットワーク](../guide/network.md)のサーバーの NBT リスト。このサーバー自身も含みます。SDK の `servers(ctx)` で読めます。ネットワークに属さないサーバーでは空です。リージョンとグローバルのスコープでも使えます。 | ロード中は `wrong_phase`。 |

## 位置を指定したサウンド {#positional-sounds}

`RegionCtx` または `ServerCtx` で `calcite.sounds.SoundEvent` を使います。`play_to` はサーバー側で距離を判定せず、指定したプレイヤーだけに試聴用の音を送ります。`at` はそのプレイヤーのワールド内の位置です。`play_at` は `world` 内で音源から 24 ブロック未満の距離にいるプレイヤーに鐘の音を送ります。範囲は音を送る相手を決めます。クライアントは、パックが別の `attenuation_distance` を指定していなければ、`16 × max(1, volume)` ブロックかけて音を小さくします。そのため、この距離でも聞こえるように鐘の音量を 1.5 にしています。

```calx
import calcite.{AbiError, Player, RegionCtx, SOUND_CATEGORY_BLOCK, Vec3, World}
import calcite.sounds.{SoundEvent}

pub fn ring_bell(ctx: RegionCtx, world: World, at: Vec3, preview: Player? = none) ! AbiError {
    let bell = SoundEvent.Inline("minecraft:block.bell.use", some(24.0f32))
    if let player = preview {
        try bell.play_to(ctx, player, SOUND_CATEGORY_BLOCK, at, seed: some(0i64))
    } else {
        try bell.play_at(ctx, world, SOUND_CATEGORY_BLOCK, at, 1.5f32, seed: some(0i64))
    }
}
```

`SoundEvent.Named` と範囲を固定していないインラインサウンドの半径は `16 × max(1, volume)` ブロックです。プラグインが範囲を指定して登録した音には、その範囲を使います。`SoundEvent.Inline` を使うと、組み込みの音でも半径を固定できます。音量とピッチの既定値は 1 です。ゼロを含む `i64` のシードを指定すると、ワールドの乱数を消費せずにクライアントが同じバリエーションを選べます。省略するとサーバーが音ごとに乱数を一つ取得します。

直接呼び出す場合は `SoundOptions.flags`（`u32`）に `SoundFlag` のビットを組み合わせます。`seed` を指定する場合は `1`、音をインラインで定義する場合は `2`、`range` をブロック単位で固定する場合は `4` を設定します。距離は有限で非負の `f32` です。`4` には `2` も必要です。未使用のフィールドとビットはゼロにします。

シグネチャ、スコープ、レイアウトはリファレンス（英語）にあります：[コア](../../../../../docs/plugins/api/core.md)、[サーバー、時間、乱数](../../../../../docs/plugins/api/server.md)、[名前空間付き ID](../../../../../docs/plugins/api/id.md)、[テキスト](../../../../../docs/plugins/api/text.md)。
