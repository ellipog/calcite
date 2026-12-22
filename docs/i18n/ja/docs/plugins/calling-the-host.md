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
| `last_error` | このハンドラー内で最後に失敗した呼び出しの失敗理由を表す文章。なければ空文字列。 | |
| `log` | `LOG_LEVEL_*` のレベルで、プラグインの ID の下にサーバーログへ 1 行書き込みます。 | 1 つのハンドラーで 128 行または 64 KiB を超えると `budget_exceeded`。 |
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
| `server_players` | ティック開始時点でオンラインの各プレイヤーの `PlayerInfo`。順序は固定です。ワールド生成では使えません。 | 読み込み中など、ホストにプレイヤーディレクトリがない場合は `wrong_phase`。 |
| `server_broadcast` | コンソールとオンラインの全プレイヤー、または指定されたパーミッションを持つプレイヤーにシステムメッセージを送信します。region と global スコープでのみ使えます。 | バイト列がテキストコンポーネントでないか、パーミッションが有効なノードでなければ `bad_argument`。 |
| `server_protocol` | サーバーが使うプロトコルバージョン。 | |
| `server_game_version` | `26.4.1` などの Minecraft バージョン。 | |
| `random_u64` | このリージョン、グローバルインスタンス、またはこのチャンクステージにおける、プラグイン専用ストリームからの 64 ビット。net スコープでは使えません。 | |
| `random_bytes` | 同じストリームからの `len` バイト。net スコープでは使えません。 | 65,536 バイトを超えると `bad_argument`。 |

## ID とテキスト {#ids-and-text}

レジストリは `REGISTRY_*` 定数で指定します。`id_resolve` から得たハンドルはサーバーの実行中ずっと有効です。名前は読み込み時に解決し、ハンドルを保持してください。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `id_resolve` | レジストリ内の名前空間付き ID（`minecraft:stone` など）のハンドル。 | `not_found` |
| `id_name` | ハンドルの名前空間付き ID。 | `bad_handle` |
| `id_in_tag` | エントリがタグに含まれるかどうか（現在のデータパックの定義に基づく）。 | `unsupported`。ただし、[`"feature"` プロバイダー](worldgen.md#feature-types)の呼び出し中のブロックを除く。 |
| `block_state_resolve` | コマンドと同じ書式で書いたブロックステート（`minecraft:oak_stairs[facing=east]` など）のランタイム ID。省略したプロパティはデフォルト値になります。 | 存在しないブロックには `not_found`。読めないテキストには `bad_argument`。ロード中、ステートがまだ与えられていないカスタムブロックには `wrong_phase`。 |
| `block_state_name` | すべてのプロパティを書き出したブロックステート（`minecraft:chest[facing=north,type=single,waterlogged=false]` など）。 | 最後のステートより後の ID には `bad_argument`。 |
| `text_parse` | `<green>Hi <bold>{name}` などのマークアップから作った、NBT 形式のテキストコンポーネント。`kit.Text.parse` がこれをラップしています。 | ワールド生成ワーカーでは `unsupported`。 |
| `text_plain` | コンポーネントのプレーンテキスト。翻訳は、サーバーのログと同じく英語になります。バニラにないキーでは、コンポーネントのフォールバック、またはキーそのものになります。起動時のプラグインの読み込み中は、バニラのテキストがまだ読み込まれていないため、翻訳は常にフォールバックかキーになります。 | バイト列がテキストコンポーネントでなければ `bad_argument`。ワールド生成ワーカーでは `unsupported`。 |

まだホストにないもの：`server_protocol`、`server_game_version`。これらは `unsupported` を返します。

シグネチャ、スコープ、レイアウトはリファレンス（英語）にあります：[コア](../../../../../docs/plugins/api/core.md)、[サーバー、時間、乱数](../../../../../docs/plugins/api/server.md)、[名前空間付き ID](../../../../../docs/plugins/api/id.md)、[テキスト](../../../../../docs/plugins/api/text.md)。
