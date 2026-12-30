---
title: 非同期 I/O
description: ティックを止めずに、HTTP リクエストの送信、ファイルの読み書き、SQLite への問い合わせ、ソケットの利用を行います。
---

# 非同期 I/O

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ティック処理の外で行う I/O。完了は記録された入力としてティックに渡るため、`--replay` は外部環境なしで再現できます (D21)。

## async_http

ティック外で HTTP または HTTPS リクエストを開始します。net スコープでは、認証プロバイダーのログインコールバックおよび変換プラグインのログイン `frame` 呼び出し（`closed` と `accepted` を除く）からのみ開始できます。`player_login` のハンドラーも呼び出せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 115 | 1.0 | region, global, net, server, live | `net_http` | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_http(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `request` | `bytes` | NBT コンパウンド: `method`、`url`、`headers`、`body`。 |
| `callback` | `u32` | 完了時にプラグインの `on_call` が受け取るコールバック番号。 |

結果: [`handle:async_op`](README.md#handles). 操作。

## async_file

ティック処理の外で `plugins/<id>/files/` 内のファイル操作を開始します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 116 | 1.0 | region, global, server, live | `files` | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_file(uint64_t ctx, uint32_t op, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len, uint32_t callback, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `op` | [`enum:FileOp`](types.md#fileop) | 操作の種類。 |
| `path` | `str` | `plugins/<id>/files/` からの相対パス。このディレクトリの外は指定できません。 |
| `data` | `bytes` | 書き込むか追記する内容。空でもかまいません。 |
| `callback` | `u32` | コールバック番号。 |

結果: [`handle:async_op`](README.md#handles). 操作。

## async_sql

ティック外でプラグイン自身の SQLite データベースに文を実行します。net スコープでは、認証プロバイダーのログインコールバックおよび変換プラグインのログイン `frame` 呼び出し（`closed` と `accepted` を除く）からのみ開始できます。`player_login` のハンドラーも呼び出せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 117 | 1.0 | region, global, net, server, live | `sqlite` | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_sql(uint64_t ctx, const uint8_t* sql_ptr, size_t sql_len, const uint8_t* params_ptr, size_t params_len, uint32_t callback, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `sql` | `str` | `?` パラメーターを含む文。 |
| `params` | `bytes` | パラメーターの NBT リスト。 |
| `callback` | `u32` | コールバック番号。 |

結果: [`handle:async_op`](README.md#handles). 操作。

## async_socket

ティック処理の外でソケットを開きます。メッセージを受信するたびに操作が再度完了します。net スコープでは、`player_login` のハンドラーだけが呼び出せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | プロトコルは TCP、UDP、WebSocket、TLS のいずれか。 |
| `address` | `str` | `host:port`、または `ws://` か `wss://` で始まる URL。 |
| `callback` | `u32` | コールバック番号。 |

結果: [`handle:async_op`](README.md#handles). ソケット。

## async_send

開いているソケットでバイト列を送信します。net スコープでは、`player_login` のハンドラーだけが呼び出せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, net, server, live | なし | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | ソケット。 |
| `data` | `bytes` | 送信するバイト列。 |

成功時は 0 を返します。

## async_result

完了した操作の結果。入力ログに記録された値です。完了するまでは `pending` を返します。net スコープでは、`player_login` のハンドラーだけが呼び出せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, net, server, live | なし | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | 操作。 |

結果: `bytes`. NBT コンパウンド。先頭に `ok` があり、その後に HTTP なら `status`、`headers`、`body`、ファイルとソケットなら `data`、SQL なら `rows`、エラーなら `error` が続きます。

## async_cancel

操作をキャンセルするか、ソケットを閉じます。net スコープでは、`player_login` のハンドラーだけが呼び出せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, net, server, live | なし | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_cancel(uint64_t ctx, uint64_t op);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | 操作。 |

成功時は 0 を返します。

## async_udp_listen

ティック外で待ち受けます。最初の成功はバインドの完了を示し、以降のコールバックは kit.udp_messages 用のデータグラム群を渡します。記録中と再生中は使用できません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 232 | 1.6 | global, server, live | `udp_listen` | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_udp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `address` | `str` | ローカル IP アドレスまたは localhost と、1024 から 65535 までのポート番号。改行の後に `from` と書くと、各データグラムに送信元のアドレスが付きます（1.900 以降）。読み取りには kit.udp_messages_from を使います。 |
| `callback` | `u32` | コールバック番号。 |

結果: [`handle:async_op`](README.md#handles). 待ち受け用ソケット。返信には kit.udp_reply、終了には async_cancel を使います。

## async_wait

プラグインの操作の結果かソケットのメッセージが届くまで、または `timeout_ms` が過ぎるまで、サーバーを止めて待ちます。Paper 用に書かれたコードは、メインスレッドでウェブやデータベースに問い合わせるときにこうします。その後 `async_result` で結果を得られ、その結果についてコールバックは呼ばれません。次の呼び出しは次の結果を返します。この時間はプラグインの予算に数えません。1 ティックの間にプラグインが待てるのは、`hold_tick` で 1 ティックにかけられる時間と同じ 5 秒までです。すべてのプラグインを合わせると、ファイルとチャンクを含めて 15 秒までで、`crash-hang-seconds` か `max-tick-time` が 25 秒に満たなければこれより短くなります。サーバーの起動中、最初のティックの前は、プラグインごとに 1 分まで待てます。ネイティブプラグインは `unsupported` を受け取ります。net スコープでは、`player_login` のハンドラーだけが呼び出せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1610 | 1.900 | global, net, server, live | `hold_tick` | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `timeout_ms` | `u32` | 待つ時間の上限 (ミリ秒)。 |

結果: [`layout:AsyncWait`](types.md#asyncwait). 何が届いたかと、かかった時間。

## async_tcp_listen

TCP 接続を待ち受けます。最初の結果は、ポートが開いたことを `address` と `port` で示すか、開けなかった理由を示します。届いた接続はそれぞれ `connection` を持つ結果になります。これは同じコールバックを持つ独立した操作で、接続元の `address` と `port` も付きます。接続から届くデータと切断は、TCP ソケットと同じく、その操作の結果です。待ち受けを取り消すとポートは閉じますが、接続は開いたままです。運営者の `listen` が許可しないアドレスと、記録中や再生中は `denied` になります。プラグインが開いたポートはすべてサーバーのログに残ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1614 | 1.900 | global, server, live | `tcp_listen` | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `address` | `str` | `host:port`。ホストはこのマシンの IP アドレス、`localhost`、またはすべてのアドレスを表す `*`。ポート 0 はシステムが選びます。1024 未満のポートには運営者の `listen` が必要です。 |
| `callback` | `u32` | コールバック番号。 |

結果: [`handle:async_op`](README.md#handles). 待ち受け。`async_cancel` でポートを閉じます。

## between_ask

2 つのティックの間にサーバーの時間が空きしだい、`between` の呼び出しを求めます。呼び出しが来る前にもう一度求めても何も変わりません。`plugin.toml` に `between_ticks = true` がないプラグインには `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1630 | 1.900 | global, server, live | なし | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

成功時は 0 を返します。

## between_left

`between` の呼び出しをあとどれだけ続けられるか。値は入力ログの記録どおりです。収まりきらない作業があるプラグインは、作業の合間にこれを確かめ、次の呼び出しを求めます。これを超えて使った時間は、後の呼び出しから差し引かれます。ティックの中では、ティックとティックの間まで待てる作業をあとどれだけ続けられるかを示します。そのための時間は、全プラグイン合わせて 1 ティックに 5 ms です。最初のティックの前と、プラグインの読み込み、再読み込み、終了の間は、代わりに最大 10 秒です。すでに 1 秒続いているティックでは 0 です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1631 | 1.900 | global, server, live | なし | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

件数を返します。 残りの時間 (マイクロ秒)。

## async_hash

パスワードをティック外でハッシュ化します。保存と確認には意図的に時間がかかるためです。Argon2、BCrypt、PBKDF2 を使えます。同時に動くハッシュは数個で、メモリは合計 256 MiB までです。残りは順番を待ちます。読み取れないリクエストや、1 つのハッシュに許される量を超えるリクエストは `bad_argument` になります。net スコープでは、認証プロバイダーのログインコールバックおよび変換プラグインのログイン `frame` 呼び出し（`closed` と `accepted` を除く）からのみ開始できます。`player_login` のハンドラーも呼び出せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1654 | 1.900 | region, global, net, server, live | なし | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `request` | `bytes` | NBT コンパウンド。`algorithm` は `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384`、`pbkdf2_sha512` のいずれか、`password` と `salt` はバイト配列、`rounds` は回数、`length` は返すバイト数で、省略すると 32 です。Argon2 には KiB 単位の `memory`（省略すると 65536）、`lanes`（省略すると 1）、バイト配列の `secret` と `data` もあります。 |
| `callback` | `u32` | 完了時にプラグインの `on_call` が受け取るコールバック番号。そのとき `async_result` の `data` にハッシュのバイト列が入ります。 |

結果: [`handle:async_op`](README.md#handles). 操作。

## async_start_tls

暗号化なしで始まり途中で切り替わるプロトコルのために、開いている TCP ソケットの上で TLS に移ります。切り替えに対するサーバーの返答をプラグインが読み終えてから呼び出します。ソケットのハンドルは変わりません。次の結果は、種類が `tls` のソケットと同じく、合意した内容とともに再び開いたことを示すか、開けなかった理由を示します。開けなかった場合、ソケットは閉じられ、暗号化なしに戻ることはありません。その結果が届くまで `async_send` は `pending` を返し、何も送りません。それより前に送ったデータは先に送られます。サーバーが送ったもののうちプラグインにまだ渡されていないものがある間は `conflict`、ソケットが開く前は `pending`、プラグインが開いた TCP 接続以外は `bad_handle`、ホストとして使えない値は `bad_argument` になります。ハンドシェイクの前にサーバーがさらに何か送ってきた場合、それは暗号化されずに届いたものなので拒否され、ソケットは閉じられます。net スコープでは、`player_login` のハンドラーだけが呼び出せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1705 | 1.900 | region, global, net, server, live | `sockets` | `async_io` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | ソケット。 |
| `server` | `str` | サーバー証明書の対象であるべき相手。プラグインが接続した名前で、ポートは含みません。改行の後に PEM 形式の証明書を書くと、システムの証明書の代わりにそれらを信頼します。 |
| `own_check` | `bool` | プラグインが自分で証明書を確認する、またはどの証明書でも受け入れるため、Calcite による確認を省くかどうか。ソケットの実際の接続先が、このマシン上のサーバーかプライベートアドレスのサーバーである場合にだけ有効です。その場合、結果の `checked` は 0 になり、`address` に IP アドレスが入ります。それ以外の接続先では、指定にかかわらず確認します。 |

成功時は 0 を返します。
