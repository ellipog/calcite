---
title: 初めての Calx ネイティブプラグイン
description: サーバーを起動せずに、ソースからプラグインをビルドし、読み込み時のログを確認します。
---

# 初めての Calx ネイティブプラグイン

Linux で `--plugin` に対応した Calx のナイトリー版に `PATH` を通します。Calcite リポジトリのルートで次のコマンドを実行し、同じリビジョンのローダーのソース、リポジトリの `calx.toml`、それが依存するパッケージ、SDK を一時ディレクトリにコピーします。以下の 4 ファイルは稼働中のサーバーの `plugins` ではなく、この一時ディレクトリに作成してください。

```sh
work=$(mktemp -d) &&
  mkdir -p "$work/bench" "$work/plugins/hello" &&
  cp calx.toml "$work/" &&
  cp -R src "$work/src" &&
  cp -R bench/properties "$work/bench/properties" &&
  cp -R plugins/sdk "$work/plugins/sdk" &&
  cd "$work"
```

```text
calx.toml
bench/
  properties/
src/try_hello.calx
plugins/
  sdk/
  hello/
    plugin.toml
    calx.toml
    hello.calx
```

## プラグインを書く {#write-the-plugin}

`plugins/hello/plugin.toml`

```toml
id = "hello"
version = "0.1.0"
api_version = "1.0"
```

`plugins/hello/calx.toml`

```toml
[package]
name = "hello"
version = "0.1.0"

[dependencies]
calcite = { path = "../sdk" }
```

プラグイン ID が `hello` なので、Calcite は既定で `hello.calx` を探します。プラグイン ID は英小文字、数字、`_`、`-` からなる 1〜64 文字で、英字で始まります。プラグインが登録するエントリの名前空間でもあるため、Calcite はバニラの名前空間である `minecraft` や、Calcite 自身の名前空間である `calcite` を ID とするプラグインを読み込みません。読み込み時に SDK の `abi.log` でレベル 2（情報）のログを出力します。呼び出しを処理しないプラグインでも、ローダーは `on_call` を必要とします。

`plugins/hello/hello.calx`

```calx
import calcite.abi

@export_c("calcite_v1_on_load")
fn on_load(ctx: u64) -> i32 {
    return abi.log(ctx, 2, String("Hello from Calx!"))
}

@export_c("calcite_v1_on_call")
fn on_call(_ctx: u64, _kind: u32, _target: u64, _input_len: u32) -> i32 {
    return 0
}
```

## ローダーを実行する {#run-the-loader}

次のプログラムでは `compile-source-plugins=true` と `trusted-source-plugins=hello` に相当する設定をコードで指定します。これで許可されるのはローカルでの `--safe-only` ビルドで、ビルド済みライブラリの読み込みは許可されません。`trusted-plugins` は空のままにします。ネイティブコードはサンドボックスではなくホストのプロセス内で動くため、内容を確認したソースだけを信頼してください。

`src/try_hello.calx`

```calx
import plugin.loader.{Notice, PluginHost, Settings}
import plugin.notices.{why}
import server.i18n.{Locale}

fn main() {
    var host = PluginHost.start(Settings { compile_source: true, trusted_source: [String("hello")] }, [])
    for n in host.take_notices() {
        match n {
            Notice.Refused(id, problem) => panic("{id}: {why(problem, Locale.En)}"),
            Notice.Log(id, _, text) => println("{id}: {text}"),
            Notice.Loaded(id, version, _, _) => println("Loaded {id} {version}"),
            _ => {},
        }
    }
    host.shutdown()
}
```

```sh
calx src/try_hello.calx
```

一時ディレクトリで上のコマンドを実行し、次の 2 行を確認します。1 行目はプラグインのログ、2 行目はローダーからの読み込み完了の通知です。

```text
hello: Hello from Calx!
Loaded hello 0.1.0
```

実際のサーバーでプラグインをテストするには、`plugins/samples/template` を出発点にして[プラグインのテスト](testing.md)に従ってください。
