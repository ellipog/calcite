---
title: プラグインのテスト
description: プレイヤーのいる実際のサーバー、またはホストだけで、両方のランタイムとリプレイでプラグインをテストします。
---

# プラグインのテスト

Calcite リポジトリの `plugins/test` はテスト用のパッケージで、`plugins/samples/template` はそれを使う小さなプラグインです。1 つのコマンドでプラグインをネイティブ版と WASM 版の両方にビルドし、テストごとに専用のサーバーとワールドを用意して、プレイヤーを参加させて実行します。

## 実際のサーバーでテストする {#test-on-a-real-server}

必要なもの：

- Calcite リポジトリのチェックアウトと Calx。
- 2026 年 12 月 29 日より新しい Calcite のナイトリー版、または Calcite 1.2 以降。すべてのファイルを展開しておきます。Wasmtime はアーカイブ内のサーバーと同じ場所にあります。
- WASM 版のビルドに使う `wasm-ld`。`PATH` に通しておきます。Linux と Homebrew では `lld`、Windows では LLVM に含まれています。

テンプレートのテストを実行します。

```sh
cd plugins/samples/template
calx tests/welcome.calx --server /path/to/calcite --accept-eula
```

`--accept-eula` を付けると、[Minecraft の EULA](https://aka.ms/MinecraftEULA) に同意したことになります。必要なのはコンピューターごとに 1 回だけです。

| 引数 | 動作 |
| --- | --- |
| `gift` | 名前にこの文字列を含むテストだけを実行します |
| `--native` | ネイティブ版だけをテストします |
| `--wasm` | WASM 版だけをテストします |
| `--server` | 使用する Calcite サーバー。省略すると、変数 `CALCITE` のサーバーか、`PATH` にある `calcite` を使います |
| `--limit` | テストを打ち切って失敗とするまでの秒数。既定値は 600 |

テストが 1 つでも失敗すると終了ステータスは 1 になるので、そのまま CI で使えます。

### テストを書く {#write-a-test}

自分のプラグインを始めるには `plugins/samples/template` をコピーします。`calx.toml` の `calcite` はチェックアウトの `plugins/sdk` を、`tests/calx.toml` の `calcite_test` は `plugins/test` を指すようにします。

テストは `Game` を受け取る関数です。

```calx
import calcite_test.{Game, run_tests}

fn it_gives_one_gift(g: mut Game) {
    var bob = g.player("bob")
    bob.says("/gift")
    bob.has("bread", 3)
    bob.says("/gift")
    bob.hears("You've had your gift")
    bob.has("bread", 3)
}

fn main() {
    run_tests("..", [("gives one gift", it_gives_one_gift)])
}
```

ワールドは平坦で、草ブロックは y -61 にあり、プレイヤーは y -60 に立ちます。時刻は常に正午、天気は常に晴れです。テストで変えない限り、モブはスポーンせず、火は燃え広がらず、作物も育ちません。プレイヤーはサバイバルモードで、オペレーターではありません。コマンドでは `bob` の名前は `AI-bob` です。1 つのサーバーに参加できるのは最大 8 人です。

| 目的 | 使うもの |
| --- | --- |
| コマンドを実行する | `g.command`、`g.command_fails`、`g.answers` |
| 時間を進める | `g.runs(200)` は 200 ティックをできるだけ速く進めます |
| ワールドを確認する | `g.has_block`、`g.has_entities`、`g.logs` |
| プレイヤーとしてチャットやコマンドを使う | `bob.says`、`bob.hears`、`bob.doesnt_hear` |
| メニューを操作する | `bob.sees_menu`、`bob.clicks`、`bob.closes_menu`、`bob.sees_no_menu` |
| プレイヤーを確認する | `bob.has`、`bob.has_health`、`bob.is_at` |
| 移動と建築をする | `bob.goes_to`、`bob.breaks`、`bob.holds`、`bob.uses` |
| アイテムを使う、戦う | `bob.uses_item`、`bob.uses_on`、`bob.attacks` |
| それ以外を確認する | `g.until("the shop is open", \|game\| ...)` |

確認は、条件が満たされるまで最大 100 ティック待ちます。`bob.hears("Time's up", ticks: 600)` のように、`ticks` で別の値を指定できます。すべての関数の説明は `plugins/test/calcite_test.calx` にあります。

### ファイルと再起動 {#files-and-restarts}

- `tests/server/` のファイルは、起動前に各サーバーへコピーされます。例：`tests/server/plugins/welcome/config.toml`。
- `g.writes` はサーバーの稼働中にファイルを書き込みます。プラグインは読み込まれるときに設定を読むので、その後に `g.restarts()` を呼び出します。プレイヤーは `bob.joins()` で参加し直す必要があります。
- `g.restarts()` ではワールドと保存データが残ります。プラグインが覚えている内容のテストに使います。
- `g.logs` で見つかるのは、サーバーが最後に起動してから出力した内容だけです。
- バンドル自体の `data/` はネイティブ版でのみ読み込まれます。両方でデータパックをテストするには、その名前空間を `tests/server/plugins/<id>/data/` に置きます。例：`data/welcome/function/`。

### テストが失敗したとき {#when-a-test-fails}

出力には、テストの行、期待した内容と実際の内容、その直前の操作、プラグインのログが表示されます。サーバーのフォルダーはワールドとログごと残り、最後の行にその場所が表示されます。

プラグインがパニックを起こすか時間制限を超えると、すべての確認に成功していてもテストは失敗します。

## ホストだけをテストする {#test-the-host-alone}

ここから先は、サーバーを使わずにプログラムの中でプラグインをテストする方法です。Calcite 自体の開発や、リプレイのようにサーバーでは確認できないもののためのものです。

[初めての Calx ネイティブプラグイン](first-plugin.md)から始めます。稼働中のサーバーの `plugins` ディレクトリではなく、ガイドの一時ディレクトリと `src/try_hello.calx` を使ってください。

ワールドジェネレーターは、テストプログラムを書かずに[描画と確認](../guide/maps.md#check-a-generator)もできます。

## 通知とログを確認する {#check-notices-and-logs}

テスト用プラグインの設定で `PluginHost.start` を呼び出します。起動直後と、テストする各呼び出しの直後に通知を取得します。`Notice.Refused` または `Notice.Faulted` があればテストを失敗させます。`Notice.Loaded` のプラグイン名とバージョン、`Notice.Log` のプラグイン ID とメッセージが期待どおりか確認します。`hello` なら `0.1.0` と `Hello from Calx!` です。整形されたコンソール行やタイムスタンプではなく、これらのフィールドを比較します。最後にホストを停止します。

[live インスタンス](live-instance.md#testing)にはワールドのあるサーバーが必要なので、テスト用サーバーでコマンドを使ってテストしてください。

## 記録とリプレイ {#record-and-replay}

リプレイのテストでは、`PluginHost.before_packs_with_inputs` と記録用の `Link` でホストを起動します。記録から作ったリプレイ用の `Link` で新しいホストを起動し、同じ入力を与えます。結果と通知を再度確認し、記録した判定がリプレイですべて読み取られたことを検証します。時間制限に依存する動作には、マシンが遅くなるのを待たず、テスト用の時計を渡します。

## 両方のランタイムで同じテストを実行する {#run-the-same-test-in-both-runtimes}

Calcite のチェックアウトのルートから、時計のリプレイテストを実行します。テストランナーはネイティブ版と WASM 版を個別にビルドし、それぞれ別の子プロセスで実行します。これにより Windows では、後片付けの前にネイティブライブラリを解放できます。

先に指定されたバージョンのバニラサーバー JAR を取得します。

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

`wasm-ld` を `PATH` に追加し、[WASM プラグインをビルドする](wasm.md)の手順で Wasmtime を用意します。`native ok` と `wasm ok` の両方が表示され、Wasmtime をスキップしたという表示がないことを確認してください。`src/test/plugin_clock_replay.calx` では、読み込んだプラグインの確認、呼び出しの実行、記録とリプレイの判定の比較を行っています。
