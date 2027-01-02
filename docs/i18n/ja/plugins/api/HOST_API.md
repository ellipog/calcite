---
title: プラグインのホスト API
description: 新しいブロックやワールドから独自のモブ AI や戦闘まで、Calcite のプラグインでできることと、そのための API と SDK。
---

# プラグインのホスト API

Calcite のプラグインは、ネイティブの Calx ライブラリか WebAssembly モジュールです。どちらも、[`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml) で定義された単一のフラットな ABI `calcite_v1` を通じてサーバーを呼び出します。[リファレンス](../../../../../docs/plugins/api/README.md)（英語）はこのファイルから生成され、すべての関数、イベント、プロバイダー、ステータス、レイアウトを掲載しています。以下のページでは、それらの使い方を説明します。

## プラグインでできること {#what-plugins-can-do}

- **ゲームに追加する：** 独自の[ブロック、アイテム、モブ、液体、レシピ](../../docs/plugins/registries.md)。
- **ワールドを作る：** プレイ中でも[ワールドを作成](../../docs/plugins/worlds-and-blocks.md)し、[地形を生成](../../docs/plugins/worldgen.md)できます。全体でも、一部の工程だけでもかまいません。
- **遊び方を変える：** 戦闘、モブの AI、経路探索、スポーン、ブロックの挙動、液体、戦利品、取引、権限を[置き換えたり調整したり](../../docs/plugins/providers.md)できます。
- **出来事に反応する：** [イベント](../../docs/plugins/events.md)がプラグインに知らせます。多くは変更や取り消しもできます。
- **一部のプレイヤーだけに見せる：** ワールドには存在しない[ホログラム、ボスバー、偽のブロック](../../docs/plugins/virtual-objects.md)。
- **プレイヤーの MOD とやり取りする：** [カスタムペイロードと生のパケット](../../docs/plugins/raw-packets.md)を使います。
- **ウェブページを公開する：** [プレイヤーが参加するのと同じアドレス](../../docs/plugins/web-pages.md)で公開できます。
- **プレイ中に再読み込みする：** [新しいバージョンに入れ替わり](../../docs/plugins/reloading.md)、プラグインが保存したデータは残ります。

Create の機械、列車、からくりを移植した [Create Onward](https://calcitemc.com/ja/plugins/create) と、ブラウザーで見られるリアルタイムの 3D 地図 [Sunstone](https://calcitemc.com/ja/plugins/sunstone) は、どちらもプラグインです。

## SDK {#the-sdk}

Calx で書くプラグインは [`plugins/sdk/`](../../../../../plugins/sdk/) の SDK を使います。ほとんどのプラグインに必要なのは、そのうち次の 3 つのモジュールです。

| モジュール | 内容 |
| --- | --- |
| `calcite` | スキーマから生成されます。`LOG_LEVEL_INFO` や `CAP_FILES` などの定数、`PlayerInfo` などのレコード、`Player` などハンドルの種類ごとの型、スコープごとのコンテキスト型を含みます。コンテキスト型のメソッドは、そのスコープで呼び出せる関数です。 |
| `calcite.attrs` | 属性です。`@plugin`、`@on`、`@command`、`@every`、`@override` などがあります。属性はプラグインのエクスポートを生成し、読み込み時に各部品を登録します。 |
| `calcite.kit` | 属性が使い、プラグインも呼び出す手書きのヘルパーです。`Text`、`Event`、`tell`、`reply`、保存されるレコード、タスク、メッセージ、非同期 I/O があります。 |

`calcite.items`、`calcite.item_types`、`calcite.item_models`、`calcite.equipment` などのアイテム用モジュールは、アイテムを編集し、作成します。[インベントリ](../../docs/plugins/inventories.md)と[イベント](../../docs/plugins/events.md)を参照してください。`calcite.abi` には、ほかのモジュールが呼び出す生の関数があります。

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

すべての呼び出しは、ホストがその呼び出しのために作成したコンテキストで実行され、すべての関数は最初の引数としてそのコンテキストを受け取ります。SDK はハンドラーにコンテキストを 6 種類の型のいずれかで渡します。各型にはそのスコープで呼び出せるメソッドだけがあるため、誤ったスコープからの呼び出しはコンパイルできません。

| スコープ | コンテキスト | 実行されるもの |
| --- | --- | --- |
| リージョン | `RegionCtx` | イベント、プレイヤーのコマンド、プレイヤー宛てのメッセージ、プレイヤーまたはチャンク宛てのタスク。それらを所有するリージョンで実行されます。リージョン内のあらゆるもののビューは、ハンドラーが戻るまで有効です。 |
| グローバル | `GlobalCtx` | 読み込みと読み込み解除、`@every` タイマー、グローバルインスタンス宛てのメッセージ、コンソールコマンド。 |
| ワールド生成 | `WorldgenCtx` | ワールド生成プロバイダーの呼び出し：チャンクワーカースレッドで実行されるチャンクステージ、スポーン位置、構造物の検索。 |
| ネットワーク | `NetCtx` | 接続のネットワーク処理：ステータス ping、ログイン、コンフィグレーション、生のパケット、カスタムペイロード。 |
| live | `LiveCtx` | [live インスタンス](../../docs/plugins/live-instance.md)の呼び出し。`live` 権限を持つネイティブプラグイン向けで、サーバースレッドで実行されます。`live_*` 関数による変更は、サーバーのどこでも即座に反映されます。 |
| ストレージ | `StorageCtx` | ワールドストレージプロバイダーの呼び出し。専用のワーカーで実行されます。[ワールドストレージ](../../../../../docs/plugins/STORAGE.md)（英語）を参照してください。 |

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

デフォルトでは、`ore_settings`、`pause_hold`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate` と `plugins/capabilities.toml` の `deny` に指定した権限を除き、プラグインが要求した権限が付与されます。この 6 つの権限は、信頼済みのプラグインにも所有者が明示的に付与する必要があります。`grant` より `deny` が優先されます。

`calcite.properties` で `require-trusted-plugins=true` を設定すると、41 個の権限のうち、`files` のように要求するだけで付与されるのは 9 個だけになります。`providers`、`console`、`net_http` などの残り 32 個は、さらにサーバー管理者が `plugins/capabilities.toml` で付与する必要があります。

```toml
[plugins.notes]
grant = ["net_http"]
```

このモードでは、`trusted-plugins` にある ID は、常に付与が必要なものを除き、付与なしでそれらを得ます。要求するだけで付与される権限は[リファレンス](../../../../../docs/plugins/api/README.md#capabilities)に、規則は[権限と予算](../../docs/plugins/capabilities-and-budgets.md)に載っています。この厳格な設定を使わない場合、サーバーは、これらの権限のうちプラグインが付与なしで得たものを起動時にログに記録します。

## バージョン {#versions}

ABI の現在のバージョンは 1.193 です。`calcite_v1` 向けにビルドしたプラグインは、ABI メジャーバージョンが 1 のどの Calcite でも読み込めます。サーバーは `api_version` のメジャーバージョンしか確認しません。ただし、`api_version` より新しい関数を呼び出す WASM プラグインはプラグインストアで受け付けられないため、使用する最も新しい関数が追加されたバージョンを指定します。マイナーバージョンでは関数、イベント、プロバイダーが追加されるだけで、それぞれが追加されたバージョンはリファレンスに載っています。古いサーバーでは新しい関数が `unsupported` を返すため、プラグインは新しいものに依存する前に `has_feature` または `abi_version` で確認します。ID はコンパイル時に埋め込まれず、読み込み時に名前で解決されるため、Minecraft のアップデート後もプラグインは動作し続けます。

Calcite 1.0 以降、プラグイン API は追加されるだけなので、1.0 向けに作ったプラグインはどの Calcite 1.x でも引き続き動きます。ただし、`mc_version` で Minecraft のバージョンを、または `protocol` でプロトコル番号を固定しているプラグインには、それに合うサーバーが必要です。

## 実装状況 {#status}

各ページは ABI 1.193 を説明しており、ホストはそのすべての関数とイベントに対応しています。[レシピの照合と、各プレイヤーに送る内容](../../docs/plugins/providers.md#providers)は、まだプラグインで置き換えられません。どちらを要求しても `unsupported` で失敗します。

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
17. [live インスタンス](../../docs/plugins/live-instance.md)
18. [非同期 I/O](../../docs/plugins/async-io.md)
19. [リソースパック](../../docs/plugins/resource-packs.md)
20. [ウェブページ](../../docs/plugins/web-pages.md)
21. [ネイティブプラグインのパッケージ化](../../docs/plugins/packaging.md)
22. [WASM プラグインのビルド](../../docs/plugins/wasm.md)
23. [ライブリロード](../../docs/plugins/reloading.md)
24. [権限と予算](../../docs/plugins/capabilities-and-budgets.md)
25. [プラグインのテスト](../../docs/plugins/testing.md)
26. [プラグインストア API](../../docs/plugins/store-api.md)
27. [Fabric MOD の移植](../../docs/plugins/porting-fabric.md)
28. [NeoForge・Forge MOD の移植](../../docs/plugins/porting-neoforge.md)
