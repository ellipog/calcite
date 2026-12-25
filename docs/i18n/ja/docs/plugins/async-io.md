---
title: 非同期 I/O
description: HTTP リクエスト、ファイル、SQLite、ソケットをティックの外で処理し、結果をリプレイ用に記録します。
---

# 非同期 I/O

サーバーはゲームの各ティックの開始時に完了した処理をまとめ、`tick_start` の前にハンドル順で `@io` を呼び出します。`record-inputs` を有効にすると、リプレイで結果を再現できます。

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

リージョンのコールバックは、要求元のプレイヤーのセッションに紐づきます。切断後も結果は届きますが、リージョン内のプレイヤーにはアクセスできません。

キャンセルするにはハンドルを保持し、同じプラグインから `try kit.cancel_io(ctx, op)` を呼び出します。キャンセルが有効になると、それ以降に届いた結果は破棄されます。実行済みの処理は元に戻りません。読み込みが完了したハンドルは次の回収時に失効します。

## 呼び出し {#the-calls}

処理を開始する各呼び出しは `Loaded.callback()` などのコールバック番号を受け取り、すぐに `AsyncOp` を返します。結果は後のティックの開始時に、その `@io` ハンドラーの呼び出しとして NBT コンパウンドで届きます：`ok` と、続いて HTTP では `status`、`headers`、`body`、ファイルとソケットのメッセージでは `data`、SQL では `rows`、`ok` が false の場合は `error` です。`IoResult` がこれを読み取り、本体は `data` に入ります。表には、各呼び出しをラップする `kit` の関数を記載しています。

`async_udp_listen` と `async_tcp_listen` を開始できるのはグローバルインスタンスだけです。他の呼び出しは、グローバルとリージョンのどちらのコールバックでも使えます。開始時に、必要な権限がなければ `missing_capability` で、プラグインの処理中の操作が 256 個ある間は `denied` で失敗します。`require-trusted-plugins=true` でも `files` と `sqlite` は要求すれば付与されますが、`net_http`、`sockets`、`udp_listen`、`tcp_listen` は、サーバー管理者が `plugins/capabilities.toml` で付与する必要があります。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `async_http(request, callback)` | HTTP または HTTPS のリクエストを送ります：`method`（省略時は `GET`）、`url`、`headers`（それぞれ `name` と `value` のコンパウンド）、`body` からなる NBT コンパウンドです。`kit.http` が `Request` からこれを組み立てます。`redirects` はたどるリダイレクトの上限で、省略時は 10、0 ならリダイレクトそのものが答えになります。リクエストの制限時間は 30 秒、`timeout_ms` がそれより短ければその時間で、16 MiB を超えるレスポンス本体は失敗します。`net_http` が必要です。 | `http://` や `https://` でない URL、空白を含む URL、`CONNECT`、`GET` や `HEAD` の本体、またはホストが設定する `Host`、`Content-Length`、`Transfer-Encoding`、`Connection` のヘッダーは `bad_argument`。 |
| `async_file(op, path, data, callback)` | `plugins/<id>/files/` の下のパスに対して、読み込み、書き込み、追記、削除、一覧（`FileOp`）を行います。書き込みはファイル全体を置き換えます。書き込みと追記は必要なフォルダーを作ります。一覧は名前を並べ替えて 1 行に 1 つずつ返します。`entries` も 1 つにつき 1 行を返し、名前の前に、バイト単位のサイズ（フォルダーは -1）と、1970 年からのミリ秒で表した最終更新時刻を付けます：`1532 1766390400000 house.nbt`。リンクは含めません。`kit.file` がこれをラップしています。`files` が必要です。 | 不明な操作、または 16 MiB を超えるデータは `bad_argument`。空のパス、絶対パス、512 バイトを超えるパス、または `.` や `..` の部分、`\`、`:` を含むパスは `denied`。シンボリックリンクを通るパスは結果の中で失敗します。`.calcite-write-` に小文字の 16 進数 32 桁が続く名前を含むパスも同様です。サーバーが書き込むときに最初に使うファイルの名前で、一覧には含まれません。 |
| `async_sql(sql, params, callback)` | プラグイン専用のデータベース `plugins/<id>/plugin.sqlite` で、`?` パラメーター付きの文を 1 つ実行します。`params` はコンパウンドの NBT リストで、各コンパウンドは `int`、`real`、`text`、`blob` のいずれか 1 つを持つか、null なら何も持ちません。空のバイト列または NBT の終了タグは、パラメーターなしを意味します。`rows` は同じ形のコンパウンドを持ち、`last_insert_id` は最後に挿入された行の ID を持ちます。`kit.sql` は `SqlValue` を受け取ります。`sqlite` が必要です。 | 空の文、1 MiB を超える文、16 MiB を超える `params`、または 1,024 個を超えるパラメーターは `bad_argument`。`params` が空でも NBT リストでも終了タグでもなければ `bad_layout`。 |
| `async_hash(request, callback)` | Argon2、BCrypt、PBKDF2 でパスワードをハッシュ化します。リクエストは `algorithm`（`argon2id`、`bcrypt`、`pbkdf2_sha256` など）、`password`、`salt`、`rounds`、`length` の NBT コンパウンドで、Argon2 では KiB 単位の `memory`、`lanes`、`secret`、`data` も使えます。バイト列は `data` で届きます。`rounds` は Argon2 のパス数、PBKDF2 の反復回数で、BCrypt では 2 のコスト乗です。BCrypt は 24 バイトを返し、保存されるハッシュに残るのはそのうち 23 バイトです。同時に動くのは最大 4 個、メモリは合計 256 MiB までで、残りは待ちます。`async_wait` で待つと、終わるまでサーバーが止まります。ケイパビリティは不要です。 | 読み取れないリクエスト、Argon2 で 8 バイト未満または BCrypt で 16 バイト以外のソルト、256 MiB、16 レーン、全パス合計 8 GiB のいずれかを超えるもの、18 を超える BCrypt のコスト、1000 万回を超える反復は `bad_argument`。 |
| `async_socket(kind, address, callback)` | `host:port`、または `ws://` や `wss://` の URL に対して、TCP、UDP、TLS、WebSocket の接続（`kit.Socket`）を開きます。受信したメッセージごとに操作が再び完了します：TCP のデータは最大 16 MiB の断片で、UDP は開いた先のアドレスからのデータグラムごとに、WebSocket はメッセージごとにまとめて届きます。16 MiB を超える WebSocket のメッセージは、ソケットを失敗で終了させます。TCP ソケットは接続時にも 1 回完了します。データはなく、接続先の IP アドレスが `address` に入ります。TLS ソケットは暗号化された TCP ソケットで、サーバーの証明書、名前、有効期間は必ず検証されます。最初の結果には `version`、`cipher`、`certificates`（サーバーの証明書、DER 形式）が入ります。システムの証明書の代わりに独自の証明書を信頼するには、アドレスの改行の後に PEM 形式で置きます。閉じたか失敗したとき、最後の結果の `ok` は false です。`kit.socket` がこれをラップしています。`sockets` が必要です。 | 解析できないアドレス、または IP アドレスでも `localhost` でもない UDP のホストは `bad_argument`。 |
| `async_udp_listen(address, callback)` | 稼働中のサーバーのグローバルコールバックから、UDP データグラムを待ち受けます。`udp_listen` が必要です。最初の成功はバインドの確認です。その後は `kit.udp_messages` で一括取得し、`kit.udp_reply` で応答します。データグラムなしで約 1200 回収集すると経路が失効します。プレイヤーは別途認証します。リスナーごとに直近の通信相手を最大 1024 件保持します。データグラムは最大 4096 バイトです。収集 1 回につき最大 256 メッセージ、各 10 バイトの付加情報を含めて計 262144 バイトまで受け取ります。超過分は通知せずに破棄します。 | 記録・再生中と、1 つのプラグインのリスナーが 4 個を超える場合は `denied`。ローカル IP または `localhost` と 1024～65535 のポートを指定しないと `bad_argument`。 |
| `async_tcp_listen(address, callback)` | 稼働中のサーバーのグローバルコールバックから、TCP 接続を待ち受けます。`tcp_listen` と、サーバー管理者が[許可する](capabilities-and-budgets.md#which-ports-a-plugin-may-open)アドレスが必要です。`address` は `host:port` で、`*` はマシンのすべてのアドレス、ポート 0 はシステムが選ぶポートです。最初の結果は、ポートが開いたことを `address` と `port` で示します。接続が届くたびに、待ち受けは `connection` を持つ結果で再び完了します。これは同じコールバックを持つ独立した `AsyncOp` で、接続元の `address` と `port` も付きます。接続から届くデータと切断は、TCP ソケットと同じく、その操作の結果です。プラグインは同時に 128 個まで開いておけ、それ以上は待たされます。待ち受けを取り消すとポートは閉じますが、接続は開いたままです。[リロード](reloading.md)では、ポートを閉じずに新しいバージョンへ引き継ぎます。 | 管理者が許可しないアドレスと、記録・再生中は `denied`。IP アドレス、`localhost`、`*` のいずれかとポートを指定しないと `bad_argument`。使用中のポートと 5 個目のポートは、結果で失敗します。 |
| `async_send(op, data)` | 開いているソケットでバイト列を送ります。`kit.send_bytes` がこれをラップしています。 | 開いているソケットでない操作は `bad_handle`。なくなった後は `stale_handle`。ほかのプラグインの操作は `not_found`。UDP リスナーでは、`kit.udp_reply` が作る返信の形でないデータは `bad_argument`。TCP の待ち受けに届いた接続で、2 MiB が送信待ちの間は `denied`。残りは後のティックで送ってください。 |
| `async_start_tls(op, server, own_check)` | プラグインが開いている TCP 接続の上で TLS に移ります。MySQL やメールの `STARTTLS` のように、暗号化なしで始まり途中で切り替わるプロトコルのためのものです。切り替えに対するサーバーの返答を読み終えてから呼び出してください。ソケットのハンドルは変わりません。次の結果は、`version`、`cipher`、`certificates`、`checked` とともに再び開いたことを示すか、開けなかった理由を示します。開けなかった場合、ソケットは閉じられ、暗号化なしに戻ることはありません。`server` は証明書の対象であるべき名前で、改行の後に、システムの証明書の代わりに信頼する証明書を書けます。`own_check` は、プラグインが自分で証明書を確認する、またはどの証明書でも受け入れるため、Calcite の確認を省くことを示します。ソケットの実際の接続先が同じマシンかプライベートアドレスのサーバーである場合にだけ有効です。その場合 `checked` は 0 になり、`address` が接続先を示します。`sockets` が必要です。 | ソケットが開く前と、すでに移行中の間は `pending`。移行中は `async_send` も `pending` を返し、何も送りません。サーバーが送ったもののうちプラグインにまだ渡されていないものがある間は `conflict`。プラグインが開いた TCP 接続以外は `bad_handle`。ホストとして使えない値や読めない証明書は `bad_argument`。ハンドシェイクの前にサーバーがさらに何か送ってきた場合、それは暗号化されずに届いたものなので、接続は失敗します。 |
| `async_result(op)` | 入力ログが記録した結果。`@io` が代わりに読み取ります。1 回限りの操作の結果は次の回収まで、ソケットの結果は次のメッセージまで保持されます。`kit.result` がこれをラップしています。 | 完了前は `pending`。なくなった後は `stale_handle`。ほかのプラグインの操作は `not_found`。 |
| `async_cancel(op)` | 操作をキャンセルするか、ソケットを閉じます。その後に届いた結果は破棄されます。`kit.cancel_io` がこれをラップしています。 | なくなった後は `stale_handle`。ほかのプラグインの操作は `not_found`。 |
| `async_wait(timeout_ms)` | プラグインの操作の結果かソケットのメッセージが届くまで、または時間が過ぎるまでサーバーを止めて待ち、どれだったかを返します。結果は、プラグインが再び待つか次の収集まで `async_result` で読めます。その結果について `@io` は呼ばれません。ほかのプラグインの結果は収集まで残ります。待てるのは、WebAssembly プラグインのグローバルインスタンス、サーバー全体に届く呼び出し、`"player_login"` のハンドラーだけです。[`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow) が必要で、待てる長さもこれで決まります。 | ネイティブプラグインでは `unsupported`。時間切れは失敗ではなく、`end` でわかります。 |
| `between_ask()` | [ティックとティックの間](#between-two-ticks)に時間ができ次第、`@on_between` を呼び出すよう求めます。呼び出される前にもう一度求めても何も変わりません。 | `plugin.toml` に `between_ticks = true` がなければ `unsupported`。 |
| `between_left()` | ティックとティックの間の番があと何マイクロ秒続けられるか。ほかの呼び出しでは 0 です。 | |

文を実行するスレッドはすべてのプラグインで共有しているため、1 つの文が使える CPU 時間は 500 ミリ秒まで、かけられる時間は全体で 5 秒までです。どちらかを超えた文は `interrupted` で失敗します。トランザクション中だった場合は、続けて `ROLLBACK` を送ってください。SQLite がすでにロールバックしていれば失敗しますが、害はありません。

プラグインのデータベースは自分のファイルに限定されているため、`ATTACH`、`VACUUM`、プラグマは失敗します。例外は `PRAGMA journal_mode = WAL` だけで、単独で、パラメーターなしで送った場合に受け付けます。これはデータベースに先行書き込みログ（WAL）を付け、小さな書き込みを大幅に速くし、`wal` という 1 行を返します。以後はファイルがログを使い続けるので、要求は 1 度で十分です。もう一度要求しても害はなく、プラグインから無効にすることはできません。その代わり、停電で最後の書き込みが失われることがありますが、データベースは壊れません。この文は、トランザクション中や、ほかのプログラムがファイルを使っている間は失敗し、その場合データベースは元のままです。古いサーバーは常に拒否します。

ログを使うと、最新の書き込みは、SQLite が `plugin.sqlite` に移すまで `plugin.sqlite-wal` にあります。大きなトランザクションを 1 度実行すると、プラグインがアンロードされるかサーバーが停止するまで、ログはその大きさのままです。データベースを手動でコピーしたり、ほかのプログラムで開いたりする前に、サーバーを停止してください。別々の時点でコピーした 2 つのファイルは整合しません。また、サーバーがまだ書き込んでいるログを、ほかのプログラムが消してしまうことがあります。クラッシュ後はログに最後の書き込みが残っていることがあるので、両方のファイルをコピーしてください。

`async_send`、`async_result`、`async_cancel` は、リージョンでもこれらのエラーをすぐに返します。操作でないハンドルには、3 つとも `bad_handle` を返します。リージョンが要求したことはバリアで実行されますが、プラグインの呼び出しからはその前に見えます。要求した呼び出し自身からはすぐに、それ以降の呼び出しからは、要求した呼び出しが成功した時点で見えます。このティックに開始した操作は `pending` で、このティックに開いたソケットには送信でき、キャンセルした操作は `stale_handle` になります。バリアまでにソケットが閉じていた場合、そのソケットを待っていた送信は破棄され、サーバーが警告をログに記録します。

## ティックとティックの間 {#between-two-ticks}

結果は通常、次のティックの開始まで待たされます。そのため、前の答えが必要な質問を 10 回続けると 10 ティックかかります。`plugin.toml` に `between_ticks = true` があるプラグインは、ティックとティックの間でも結果が届き次第受け取り、そこで求めたものはすぐに送り出されます。

`@io` ハンドラーの後、サーバーはプラグインに `@on_between` 関数（`fn name(ctx: GlobalCtx)`）があればそれを呼び出します。プラグインから `between_ask` でこの呼び出しを求めることもできます。

- 1 回の番は、`@io` ハンドラーと `@on_between` を合わせて 10 ms までです。残り時間は `between_left` でわかります。ティックとティックの間に使えるのは、全プラグイン合わせて 30 ms です。超えた分は次の番から差し引かれます。
- サーバーは番と番の間にプレイヤーのパケットを処理するので、前の番からワールドが変わっていることがあります。タスク、UDP リスナー宛てのデータグラム、ほかに開いている接続のない TCP ポートへの接続は、これまでどおりティックで届きます。
- ティックが 50 ms をすべて使うサーバーには、間の時間がありません。その場合、結果はこのキーがないときと同じく次のティックの開始時に届きます。

## 記録とリプレイ {#recording-and-replay}

処理中の操作がある間、記録モードの `Link` は回収時（`ServiceHost.cut`）に毎回、空でも `PLUGIN_IO` のバッチを保存します。各項目には操作ハンドル、エンコードされた結果、終了フラグが含まれ、ハンドル順に並びます。リプレイではハンドルで同じ操作を照合し、ファイルを再度読み込まずに同じ回収時点で各バッチを返します。

記録は非公開にしてください。プラグインがバイト数しかログに出力しなくても、ファイルの全内容やエラーメッセージが記録に含まれることがあります。

リファレンス（英語）：[非同期](../../../../../docs/plugins/api/async.md)。
