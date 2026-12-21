---
title: プラグインのホスト API
description: プラグインが calcite_v1 を通じて Calcite を呼び出す方法、その上にある SDK、分野別のガイドページ。
---

# プラグインのホスト API

Calcite のプラグインは、ネイティブの Calx ライブラリか WebAssembly モジュールです。どちらも、[`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml) で定義された単一のフラットな ABI `calcite_v1` を通じてサーバーを呼び出します。[リファレンス](../../../../../docs/plugins/api/README.md)（英語）はこのファイルから生成され、すべての関数、イベント、プロバイダー、ステータス、レイアウトを掲載しています。以下のページでは、それらの使い方を説明します。

## SDK {#the-sdk}

Calx で書くプラグインは [`plugins/sdk/`](../../../../../plugins/sdk/) の SDK を使います。SDK には 3 つのモジュールがあります。

| モジュール | 内容 |
| --- | --- |
| `calcite` | スキーマから生成されます。`LOG_LEVEL_INFO` や `CAP_FILES` などの定数、`PlayerInfo` などのレコード、`Player` などハンドルの種類ごとの型、スコープごとのコンテキスト型を含みます。コンテキスト型のメソッドは、そのスコープで呼び出せる関数です。 |
| `calcite.attrs` | 属性です。`@plugin`、`@on`、`@command`、`@every`、`@override` などがあります。属性はプラグインのエクスポートを生成し、読み込み時に各部品を登録します。 |
| `calcite.kit` | 属性が使い、プラグインも呼び出す手書きのヘルパーです。`Text`、`Event`、`tell`、`reply`、保存されるレコード、タスク、メッセージ、非同期 I/O があります。 |

プラグインは 1 つの `@plugin` 構造体に部品を列挙します。属性を付けた関数はそれぞれ、関数名を UpperCamelCase にした名前の部品になります。たとえば `count` は `Count` です。

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} players online")
}
```

構造体に列挙されていない部品は実行されません。タスクを予約するときにタスクの部品名を使うように、プラグインがほかの場所でその名前を使っていない限り、ビルドはその属性の位置で失敗します。

```text
`count` is an `@every` timer that no `@plugin` struct lists, so it never runs: add `count: Count` to the plugin's `@plugin` struct
```

[初めての Calx ネイティブプラグイン](../../docs/plugins/first-plugin.md)で、プラグインを 1 つビルドして読み込みます。

## コンテキストとスコープ {#contexts-and-scopes}

すべての呼び出しは、ホストがその呼び出しのために作成したコンテキストで実行され、すべての関数は最初の引数としてそのコンテキストを受け取ります。SDK はハンドラーにコンテキストを 4 種類の型のいずれかで渡します。各型にはそのスコープで呼び出せるメソッドだけがあるため、誤ったスコープからの呼び出しはコンパイルできません。

| スコープ | コンテキスト | 実行されるもの |
| --- | --- | --- |
| リージョン | `RegionCtx` | イベント、プレイヤーのコマンド、プレイヤー・エンティティ・チャンク宛てのタスクとメッセージ。それらを所有するリージョンで実行されます。リージョン内のあらゆるもののビューは、ハンドラーが戻るまで有効です。 |
| グローバル | `GlobalCtx` | 読み込みと読み込み解除、`@every` タイマー、グローバルインスタンス宛てのメッセージ、コンソールコマンド。 |
| ワールド生成 | `WorldgenCtx` | ワールド生成プロバイダーのチャンクステージ。チャンクワーカースレッドで実行されます。 |
| ネットワーク | `NetCtx` | プレイ状態以外の接続：ステータス ping、ログイン、コンフィグレーション、生のパケット。 |

コンテキストはハンドラーが実行されている間だけ有効です。`Player` や `Task` などのハンドルは保存でき、リージョン間で送信できます。プレイヤーが退出した、またはエンティティが消えたハンドルは `stale_handle` を返します。

## エラー {#errors}

失敗した呼び出しは `AbiError` を返します。`code` は負のステータス値で、`name()` は `not_found` のようなステータス名です。`last_error` は、ログ出力用に理由を文章で返します。どの呼び出しも、次のステータスで失敗することがあります。

| ステータス | 発生する場合 |
| --- | --- |
| `unsupported` | ホストがその関数、またはその機能を提供していない。 |
| `missing_capability` | 関数が必要とする権限がプラグインに付与されていない。 |
| `wrong_phase` | プラグインの読み込み中にしか使えない関数で、読み込みがすでに終わっている。 |
| `stale_context` | コンテキストがハンドラーの終了後も保持されていた。 |
| `budget_exceeded` | プラグインがティックの実行予算を超えた、または 1 回の呼び出しで大量のログを出力した。 |

各ガイドページには、そのページの呼び出しが返すステータスを載せています。すべてのステータスは[リファレンス](../../../../../docs/plugins/api/README.md#statuses)にあります。

## 機能と権限 {#features-and-capabilities}

機能はホストが提供するもので、`FEATURE_ASYNC_IO` などの機能の有無は `has_feature` で問い合わせます。権限はプラグインに許可されるもので、`has_capability` で問い合わせます。プラグインは `plugin.toml` で権限を要求します。

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

21 個の権限のうち 9 個は、`files` のように要求すれば付与されます。`providers`、`console`、`net_http` などの残り 12 個は、さらにサーバー管理者が `plugins/capabilities.toml` で付与する必要があります。

```toml
[plugins.notes]
grant = ["net_http"]
```

どの権限がどちらに当たるかは[リファレンス](../../../../../docs/plugins/api/README.md#capabilities)に載っています。

## バージョン {#versions}

`calcite_v1` 向けにビルドしたプラグインは、ABI メジャーバージョンが 1 のどの Calcite でも読み込めます。マイナーバージョンでは関数、イベント、プロバイダーが追加されるだけなので、プラグインは自身のビルドより新しいものに依存する前に `has_feature` で確認します。ID はコンパイル時に埋め込まれず、読み込み時に名前で解決されるため、Minecraft のアップデート後もプラグインは動作し続けます。

## 実装状況 {#status}

各ページは現在の 1.0 スキーマを説明しています。1.0 のリリースまでは、まだ追加されることがあります。ホストはまだすべての関数を実装しておらず、すべてのイベントを発火してもいません。実装されていない関数は `unsupported` を返します。各ページでは、そのページの呼び出し、イベント、プロバイダーのうちまだ動作しないものを 1 行で示しています。

## ページ {#pages}

1. [初めての Calx ネイティブプラグイン](../../docs/plugins/first-plugin.md)
2. [ホストの呼び出し](../../docs/plugins/calling-the-host.md)
3. [イベント](../../docs/plugins/events.md)
4. [プレイヤー](../../docs/plugins/players.md)
5. [エンティティ](../../docs/plugins/entities.md)
6. [ワールドとブロック](../../docs/plugins/worlds-and-blocks.md)
7. [インベントリ](../../docs/plugins/inventories.md)
8. [仮想オブジェクト](../../docs/plugins/virtual-objects.md)
9. [コマンドとパーミッション](../../docs/plugins/commands-and-permissions.md)
10. [データと設定](../../docs/plugins/data-and-config.md)
11. [タスクとメッセージ](../../docs/plugins/tasks-and-messages.md)
12. [サービス](../../docs/plugins/services.md)
13. [レジストリ](../../docs/plugins/registries.md)
14. [プロバイダー](../../docs/plugins/providers.md)
15. [ワールド生成](../../docs/plugins/worldgen.md)
16. [生のパケットと Mod 入りクライアント](../../docs/plugins/raw-packets.md)
17. [非同期 I/O](../../docs/plugins/async-io.md)
18. [リソースパック](../../docs/plugins/resource-packs.md)
19. [ネイティブプラグインのパッケージ化](../../docs/plugins/packaging.md)
20. [WASM プラグインのビルド](../../docs/plugins/wasm.md)
21. [ライブリロード](../../docs/plugins/reloading.md)
22. [権限と予算](../../docs/plugins/capabilities-and-budgets.md)
23. [プラグインのテスト](../../docs/plugins/testing.md)
