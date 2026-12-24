---
title: プラグインのテスト
description: プラグインの通知とログを確認し、両方のランタイムとリプレイで動作をテストします。
---

# プラグインのテスト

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
