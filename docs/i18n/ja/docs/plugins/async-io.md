---
title: ファイルの非同期読み込み
description: プラグインホストで読み込みを要求し、結果をリプレイする方法。
---

# ファイルの非同期読み込み

サーバーはゲームの各ティックの開始時に完了した処理をまとめ、`tick_start` の前にハンドル順で `@io` を呼び出します。`record-inputs` を有効にすると、リプレイで結果を再現できます。

リージョンのコールバックは、要求元のプレイヤーのセッションに紐づきます。切断後も結果は届きますが、リージョン内のプレイヤーにはアクセスできません。

ABI が要求する `files`（`CAP_FILES`）権限を `plugin.toml` の `capabilities = ["files"]` で申請します。`plugins/notes/files/note.txt` に `hello` と書き込みます。パスは `plugins/<id>/files/` からの相対パスです。読み込み時はデータを送信しないので `[]` を渡します。

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN}
import calcite.attrs.{every, io, plugin}
import calcite.kit
import calcite.kit.{FileOp, IoResult}

@plugin(id: "notes", name: "Notes", version: "0.1.0")
pub struct Notes {
    refresh: Refresh
    loaded: Loaded
}

@every(ticks: 1200)
pub fn refresh(ctx: GlobalCtx) ! AbiError {
    _ = try kit.file(ctx, FileOp.Read, String("note.txt"), [], Loaded.callback())
}

@io
pub fn loaded(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if r.ok {
        try kit.log(ctx, LOG_LEVEL_INFO, "Read {r.data.len()} bytes")
    } else {
        try kit.log(ctx, LOG_LEVEL_WARN, String("Read failed"))
    }
}
```

## 要求と完了 {#submission-and-completion}

`refresh` は 1,200 ティックごとに読み込みを要求します。権限がない場合やパスが `../note.txt` のように無効な場合、`try` は直ちに `AbiError` を呼び出し元に返します。拒否された要求に対してコールバックは呼ばれません。

要求が受理されると、ファイルの内容ではなく `AsyncOp` が返ります。`@io` は `loaded` から `Loaded.callback()` を生成します。両方の関数に対応する部品を `Notes` に登録してください。この例では両方とも `GlobalCtx` を使います。リージョンから要求する場合はハンドラーに `RegionCtx` を使います。リージョンの要求は同期バリアまでキューに入ります。

読み込みはティックスレッドとは別のワーカーが行います。完了時は `r.data` を使う前に `r.ok` を確認します。ファイルが存在しない場合や 16 MiB を超える場合は `r.ok == false` となり、`r.error` に理由が入ります。空のファイルでも読み込みは成功します。

キャンセルするにはハンドルを保持し、同じプラグインから `try kit.cancel_io(ctx, op)` を呼び出します。キャンセルが有効になると、それ以降に届いた結果は破棄されます。実行済みの処理は元に戻りません。読み込みが完了したハンドルは次の回収時に失効します。

## 記録とリプレイ {#recording-and-replay}

処理中の操作がある間、記録モードの `Link` は回収時（`ServiceHost.cut`）に毎回、空でも `PLUGIN_IO` のバッチを保存します。各項目には操作ハンドル、エンコードされた結果、終了フラグが含まれ、ハンドル順に並びます。リプレイではハンドルで同じ操作を照合し、ファイルを再度読み込まずに同じ回収時点で各バッチを返します。

記録は非公開にしてください。プラグインがバイト数しかログに出力しなくても、ファイルの全内容やエラーメッセージが記録に含まれることがあります。
