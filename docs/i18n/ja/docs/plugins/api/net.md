---
title: プロトコルと接続
description: 生のパケットを読み取り、変更、送信し、カスタムペイロードチャンネルを使い、誰がログインできるかを決めます。
---

# プロトコルと接続

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

生パケット、ハンドシェイク、カスタムペイロードチャンネル、構成タスク、レジストリの再マッピング、ログイン判定。生パケットの関数はプロトコルバージョンに固定されます。

## packet_intercept

クライアントが送受信する種類のパケットを捕捉します。ネットワークコンテキストで `packet` 呼び出しとして届きます。ログイン中は `unsupported`、Calcite が専用に扱うパケットは `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, ロード時のみ | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | 接続状態。 |
| `direction` | [`enum:Direction`](types.md#direction) | 通信方向。 |
| `packet` | `u32` | このプロトコルバージョンでのパケット ID。 |
| `priority` | [`enum:Priority`](types.md#priority) | ハンドラーが実行されるタイミング。 |

結果: [`handle:subscription`](README.md#handles). 購読。

## packet_read

捕捉したパケットの本体。長さと ID は含みません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 本体。

## packet_replace

捕捉したパケットの本体を置き換えます。サーバーからのパケットにクライアントがリスト中の位置で応答する場合は `denied`、本体が 1 MiB を超える場合は `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `data` | `bytes` | 新しい本体。 |

成功時は 0 を返します。

## packet_cancel

捕捉したパケットを破棄します。ハンドシェイク、および Calcite が接続用に内容を保持するかクライアントの応答を待つサーバー送信パケットには `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

成功時は 0 を返します。

## packet_send

プラグインが組み立てたパケットを接続に送信します。サーバースコープでは、同じ呼び出しのメッセージ、タイトル、メニューと順番どおりに送られ、リージョンやグローバルインスタンスからは次のティックの開始時に送られます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net, server, live | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 接続。 |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | 対象プロトコル状態。接続の状態と一致する必要があります。 |
| `packet` | `u32` | パケット ID。 |
| `data` | `bytes` | 本体。 |

成功時は 0 を返します。

## handshake_read

現在の接続のハンドシェイク。クライアントが送ったとおりの内容です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. ハンドシェイクパケットの本体。

## handshake_replace

プロキシの転送と同様に、Calcite が読む前に現在の接続のハンドシェイクを置き換えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `data` | `bytes` | 新しい本体。 |

成功時は 0 を返します。

## channel_register

カスタムペイロードチャンネルを登録し、`minecraft:register` で通知します。このチャンネルのペイロードは呼び出しの入力として届きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, ロード時のみ | `modded_clients` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `channel` | `str` | チャンネル ID。 |
| `states` | `u32` | チャンネルを開く状態。`ProtocolState` の値ごとに 1 ビット。 |

成功時は 0 を返します。

## custom_payload_send

登録済みチャンネルでカスタムペイロードを送ります。リージョンやグローバルの呼び出しで成功しても、キューに入っただけで配信は保証されません。呼び出し成功後、接続が失効している、プロトコルが非対応の状態に変わった、またはクライアントがプレイ状態でチャンネルを通知していない場合は、ネットワークが破棄します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net, server, live | `modded_clients` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 接続。 |
| `channel` | `str` | チャンネル ID。 |
| `payload` | `bytes` | ペイロード。 |

成功時は 0 を返します。

## config_task_register

構成タスクを登録します。各接続は構成完了前に実行します。Mod の検出、バージョン制限、レジストリ同期に使えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, ロード時のみ | `modded_clients` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | プラグインの名前空間内のタスク名。 |

結果: [`handle:config_task`](README.md#handles). タスク。

## config_task_finish

接続の構成タスクを完了し、構成を続行するかクライアントを切断します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 接続。 |
| `task` | [`handle:config_task`](README.md#handles) | タスク。 |
| `accept` | `bool` | クライアントの続行を許可するか。 |
| `reason` | `bytes` | 拒否理由を表す NBT テキストコンポーネント。空でもかまいません。 |

成功時は 0 を返します。

## registry_remap

クライアントの Mod が別の番号を使う場合に、接続ごとにレジストリのネットワーク ID を再マッピングします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 接続。 |
| `registry` | [`enum:Registry`](types.md#registry) | レジストリ。 |
| `mapping` | `bytes` | リトルエンディアンの `u32` の組。サーバー ID、クライアント ID の順。 |

成功時は 0 を返します。

## auth_complete

認証プロバイダーが扱うログインを判定します。プロバイダーの呼び出しでは接続ハンドルを使います。後のグローバルコールバックでは、その呼び出しで受け取ったログイントークンを使います。コールバックが成功したときにのみ判定が適用されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net, global, server, live | `auth` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | net スコープでは現在の接続、global スコープでは保留したログインのトークン。 |
| `accept` | `bool` | ログインを許可するか。 |
| `profile` | `bytes` | 名前なし NBT コンパウンド: `uuid` (整数 4 個の配列)、`name` (文字列)、`properties` (文字列 `name`、`value` と任意の `signature` を持つコンパウンドのリスト)、または拒否理由のテキストコンポーネントを入れた `reason`。 |

成功時は 0 を返します。

## packet_intercept_for

プラグインのクライアント向けパケット捕捉を 1 接続または全接続で切り替えます。全接続では今後の接続にも適用し、個別設定を消去します。初期状態では全接続で有効です。ロード中は全接続についてのみ呼び出せ、初期状態を設定します。ネットワーク呼び出しでは戻った後に送信するパケットに、サーバースコープでは呼び出しの順番でその後に送信するものに、それ以外では次のティックの開始時に適用します。このプラグインのクライアント向け捕捉でない購読や接続ハンドルでないキーは `bad_handle`、切断済みの接続は `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net, server, live | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | `packet_intercept` が返すクライアント向けパケット捕捉。 |
| `connection` | `u64` | 接続ハンドル。0 は全接続。 |
| `on` | `bool` | その接続のパケットを捕捉するか。 |

成功時は 0 を返します。

## connection_translate

ハンドシェイクのパケット呼び出し中に現在の接続の生フレーム変換を排他取得します。取得後は status、login、configuration、play の全受信フレームがデコード前に `frame` 呼び出しへ渡され、Calcite の全送信フレームもエンコード後に `frame` 呼び出しへ渡されます（観測専用や状態遷移パケットを含む）。`PRIORITY_OBSERVE` では `denied`、ハンドシェイク外では `wrong_phase`、プロトコルが非正または不明なフラグでは `bad_argument`、他プラグインが取得済みなら `conflict`、別の接続では `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 206 | 1.3 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_translate(uint64_t ctx, uint64_t connection, int32_t client_protocol, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 現在の接続。 |
| `client_protocol` | `i32` | クライアントが話すプロトコル番号（正の整数）。 |
| `flags` | [`enum:TranslateFlag`](types.md#translateflag) | `TranslateFlag` のビットマスク（標準変換は 0）。 |

成功時は 0 を返します。

## frame_replace

現在の `frame` 呼び出しのパケットIDと本体の両方を置換します。受信側の置換は新しいIDのサーバー向けパケットとしてデコードされ、送信側の置換は観測専用制限やサーバー側ID制限なしで直接クライアントへ送信されます。送受信の `frame` 呼び出し外では `wrong_phase`、IDが `0x7FFFFFFF` 超または本体が 2 MiB 超では `bad_argument`、変更上限 8 MiB 超では `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 207 | 1.3 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_frame_replace(uint64_t ctx, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `packet` | `u32` | 置換後のワイヤーパケットID。 |
| `data` | `bytes` | 長さとIDを除いた置換後のパケット本体。 |

成功時は 0 を返します。

## frame_emit

`connection_translate` で取得した接続に生フレームを送出します。`clientbound` は `connection_set_encryption`・`connection_set_compression` と呼び出し順を保ってクライアントへ直接送信され、`serverbound` は `frame` を再入せずに Calcite の受信ハンドラへ直接渡されます。`global` スコープからの呼び出しはネットワークスレッドで適用されます。未取得接続または `PRIORITY_OBSERVE` では `denied`、`closed`・認証プロバイダー呼び出し・`accepted` での `serverbound` では `wrong_phase`、方向が不正、パケット ID が `0x7FFFFFFF` を超える、または本体が 2 MiB を超える場合は `bad_argument`、切断済みなら `stale_handle`、8 MiB 超では `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 208 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_frame_emit(uint64_t ctx, uint64_t connection, uint32_t direction, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 取得済みの接続。 |
| `direction` | [`enum:Direction`](types.md#direction) | Calcite へサーバー向け注入するか、クライアントへ送信するか。 |
| `packet` | `u32` | ワイヤーパケットID。 |
| `data` | `bytes` | 長さとIDを除いたパケット本体。 |

成功時は 0 を返します。

## connection_state_read

`connection` に保存されたこのプラグイン専用の接続ごとバイトバッファを読み取ります。未設定の場合は空バイト列を返します。状態はプラグインごとに分離され、切断時に自動解放されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 209 | 1.3 | net, region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_connection_state_read(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 対象の接続。 |

結果: `bytes`. 保存されているバイト列（未設定時は空）。

## connection_state_write

`connection` にこのプラグイン専用の接続ごとバイトバッファを保存します（最大 256 KiB、空で消去）。同一呼び出し内の後続読み取りから即座に参照でき、切断まで保持されます。`closed` または認証プロバイダー呼び出しでは `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 210 | 1.3 | net, region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_connection_state_write(uint64_t ctx, uint64_t connection, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 対象の接続。 |
| `data` | `bytes` | 保存するバイト列（最大 256 KiB、空で消去）。 |

成功時は 0 を返します。

## connection_protocol_set

現在の接続に記録されるクライアントプロトコル番号を設定します。`connection_info` とオンラインモードの X25519 セッション鍵導出に使用されます。`PRIORITY_OBSERVE` または別プラグインが `connection_translate` で取得済みなら `denied`、非正の値では `bad_argument`、`closed`・`accepted`・認証プロバイダー呼び出し・暗号化開始後・configuration/play では `wrong_phase`、別接続では `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 211 | 1.3 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_protocol_set(uint64_t ctx, uint64_t connection, int32_t protocol);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 現在の接続。 |
| `protocol` | `i32` | クライアントのプロトコル番号（正の整数）。 |

成功時は 0 を返します。

## connection_info

`connection` のメタデータを無名バイナリ NBT コンパウンドで返します。`handle` (Long)、`protocol` (Int)、`server_protocol` (Int)、`server_version` (String)、`state` (Int, `ProtocolState`)、`online_mode` (Byte)、`velocity_forwarding` (Byte)、`compression_threshold` (Int、サーバー設定のしきい値、無効時 -1)、`encrypted` (Byte)、`compressed` (Byte)、`translated` (Byte)、`host` (String、クライアントの接続先)、`typed_host` (String、プレイヤーが入力したホスト。SRV レコードで別の接続先に案内された場合は `host` と異なります。26.4 以降のクライアントだけが送り、それ以外は `host` と同じです)、`port` (Int)、`peer_ip` (String)、`peer_port` (Int)、1.900 以降は `transferred` (Byte、別のサーバーがクライアントをここへ送ったかどうか)、`brand` (String、クライアントが名乗る名前。名乗るまではありません)、`channels` (String の List、クライアントが知らせたカスタムペイロードチャンネル) と `options` (Compound、クライアント自身の設定: `locale` (String), `view_distance` (Int), `chat_visibility` (String: `full`, `system`, `hidden`), `chat_colors` (Byte), `skin_parts` (Int), `main_hand` (String: `left`, `right`), `text_filtering` (Byte), `server_listing` (Byte), `particles` (String: `all`, `decreased`, `minimal`)) を含みます。プラグインがプレイヤーに別の名前を付けている間は、`display_name`（テキストコンポーネント）と `display_end`（String、末尾の `§` コード）も含みます。プラグインが設定すると、プレイヤーリストの上と下のテキストコンポーネント `header` と `footer`、設定された回数 `tab_count` (Int) も含みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 212 | 1.3 | net, region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_connection_info(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 対象の接続。 |

結果: `bytes`. 接続とサーバーのプロトコルメタデータを含む無名バイナリ NBT コンパウンド。

## connection_disconnect

`connection` を `reason` で正常切断します。状態に応じた切断パケット（handshake の login/transfer または login では `login_disconnect`、configuration/play では `disconnect`、status またはハンドシェイク受信前ではそのまま切断）を送信します。`PRIORITY_OBSERVE` では `denied`、`closed`・認証プロバイダー呼び出し・切断パケット変換中では `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 213 | 1.3 | net, global, server, live | `raw_packets` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_connection_disconnect(uint64_t ctx, uint64_t connection, const uint8_t* reason_ptr, size_t reason_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 切断する接続。 |
| `reason` | `bytes` | NBT テキストコンポーネント形式の切断理由（空で既定メッセージ）。 |

成功時は 0 を返します。

## connection_set_encryption

`connection_translate` で取得した接続で AES-128-CFB8 暗号化を有効にします（`frame_emit` との呼び出し順を保持）。26.4 未満の対称暗号化では 16 バイト（`in_key = in_iv = out_key = out_iv = secret`）、26.4 以降の分離鍵暗号化では 64 バイト（`in_key[16] || in_iv[16] || out_key[16] || out_iv[16]`）を渡します。未取得接続は `denied`、それ以外の長さは `bad_argument`、login 外または暗号化がすでに有効な場合は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 214 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_set_encryption(uint64_t ctx, uint64_t connection, const uint8_t* keys_ptr, size_t keys_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 取得済みの接続。 |
| `keys` | `bytes` | 16 バイト（対称秘密鍵）または 64 バイト (`in_key`, `in_iv`, `out_key`, `out_iv`)。 |

成功時は 0 を返します。

## connection_set_compression

`connection_translate` で取得した接続で zlib 圧縮を設定します（`frame_emit` との呼び出し順を保持）。0 以上で閾値（バイト）を有効化、-1 で無効化します。未取得接続は `denied`、-1 未満は `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 215 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_set_compression(uint64_t ctx, uint64_t connection, int32_t threshold);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 取得済みの接続。 |
| `threshold` | `i32` | 圧縮閾値（バイト）、または無効化の -1。 |

成功時は 0 を返します。

## connection_login_complete

`connection_translate` と `TRANSLATE_FLAG_OWN_LOGIN` で取得した接続のログインを完了します。26.4.1 ログインパケットを送らずに Calcite の通常の入室検査（`pre_auth`、BAN、ホワイトリスト、人数上限、`player_login` イベント、重複ログイン処理）を実行し、既定では即座に configuration へ移行します（`enter_configuration` が 0 の場合は `ProtocolSwitching` で `login_acknowledged` を待ちます）。`own_login` 未取得や `PRIORITY_OBSERVE` では `denied`、login 外・`closed`・開始済みでは `wrong_phase`、不正なプロフィール複合体は `bad_argument` を返します（1 MiB 超、無効なユーザー名、プロパティが 16 個超、またはプロパティの `name`/`value`/`signature` が 64/32767/1024 UTF-16 コード単位超）。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 216 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_login_complete(uint64_t ctx, uint64_t connection, const uint8_t* profile_ptr, size_t profile_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 取得済みの接続。 |
| `profile` | `bytes` | `name` (String、必須)、任意の `uuid` (ハイフン有無の String または長さ 4 の IntArray)、任意の `properties` (最大 16 個の `{name, value, signature?}` リスト)、任意の `enter_configuration` (Byte または Int、既定 1) を持つ無名バイナリ NBT コンパウンド。 |

成功時は 0 を返します。

## registry_remap_fallback

現在の接続のレジストリに対して多対一の送信フォールバック対応を設定します（例: 新ブロックを石へマップ）。そのレジストリの既存の全単射・フォールバック対応を置き換えます。`block` では `(server_block_state_id, client_block_state_id)`、それ以外では `(server_id, client_id)` の組を渡します。空配列は有効なフォールバックのみを解除し、全単射の `registry_remap` は維持します。`PRIORITY_OBSERVE` では `denied`、ハンドシェイク以外のパケットフック・`closed`・`accepted`・認証プロバイダー呼び出しでは `wrong_phase`、未知のレジストリ、8 で割り切れない長さ、サーバー ID の重複、範囲外のクライアント ID は `bad_argument`、別接続は `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 217 | 1.3 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_registry_remap_fallback(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 現在の接続。 |
| `registry` | [`enum:Registry`](types.md#registry) | 対象のレジストリ。 |
| `mapping` | `bytes` | リトルエンディアン `u32` ペア: サーバーID（`block` はブロック状態ID）、続けてクライアント側フォールバックID。 |

成功時は 0 を返します。

## custom_payload_channel

現在のカスタムペイロードのチャンネルを特定します。数値のターゲットとペイロードのバイト列は変わりません。このプラグインが所有するチャンネルのネットワーク `message` コールバック以外では、構成タスクの実行中も含めて `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 240 | 1.6 | net | `modded_clients` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_custom_payload_channel(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `str`. 名前空間を含む完全なチャンネル ID。

## connection_server_steers

`connection` のプレイヤーが操縦するものをサーバーが動かすかどうかを設定します。クライアント自身がまだ動かしていなかった時代の、変換されたクライアント向けです。有効な間は、操縦中のウマ、ラクダ、ブタ、ストライダー、オウムガイ、ハッピーガスト、ボート、いかだを、最後の `player_input` のキー、視線、騎乗ジャンプに従って、現在のクライアントが動かすのと同じように動かします。動きは、それが見えるほかの全員と同じように本人にも送られ、それに対する本人の `move_vehicle` は無視されます。設定するまでは無効で、再設定するか接続が閉じるまで保たれます。`PRIORITY_OBSERVE` の場合、またはこのプラグインが `connection_translate` で接続を取得していない場合は `denied`、play 以外と `closed`、`accepted`、認証プロバイダーの呼び出しでは `wrong_phase`、別の接続では `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 267 | 1.12 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_server_steers(uint64_t ctx, uint64_t connection, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | このプラグインが取得した現在の接続。 |
| `on` | `bool` | 操縦するものをサーバーが動かすかどうか。 |

成功時は 0 を返します。

## connection_clicks_by_item

`connection` の `container_click` がコンポーネントなしで伝えたスタックを、アイテムと個数だけで比較するかどうかを設定します。サーバーと同じ形でコンポーネントを伝えられない、変換されたクライアント向けです。Calcite は、クリックが伝えるクライアント側の内容をサーバーの内容と比較し、異なるものを送信します。有効な間、`コンポーネントなし` は `なし` ではなく `不明` を意味するため、エンチャントされたスタックや名前付きのスタックがクリックのたびに再送されることはありません。設定または削除されたコンポーネントが一つでもあるスタックは、これまでどおり完全に比較されます。どちらの場合もクリックが動かすのはサーバー自身のスタックで、古い状態 ID のときはすべてが送信されます。設定するまでは無効で、再設定するか接続が閉じるまで保たれます。`PRIORITY_OBSERVE` の場合、またはこのプラグインが `connection_translate` で接続を取得していない場合は `denied`、play 以外と `closed`、`accepted`、認証プロバイダーの呼び出しでは `wrong_phase`、別の接続では `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 268 | 1.13 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_clicks_by_item(uint64_t ctx, uint64_t connection, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | このプラグインが取得した現在の接続。 |
| `on` | `bool` | コンポーネントのないスタックをアイテムと個数だけで比較するかどうか。 |

成功時は 0 を返します。

## connection_use_once

変換されたクライアントの 1 回のクリックで使うものを 1 つだけにするかどうかを設定します。1 回のクリックは最大 4 回の使用で、順番はブロックまたはエンティティへのメインハンド、メインハンド単独、それらへのもう一方の手、もう一方の手単独です。サーバーと同じバージョンのクライアントは、最初に受け付けられた使用、またはブロックに対して失敗した使用で止まります。知らないブロックやアイテムの代わりに別のものを見せられている古いクライアントは、判断を誤って続けます。有効な間、終わったクリックの後の使用は何もしません。そのシーケンスは確認応答され、インベントリとクリックしたブロックが再送されます。使用が見送られた場合は、次の使用の番になります。同じクリックと見なすのは、同じティックか次のティックで、間に腕振り、キープアライブと ping への応答、チャンクバッチの受信通知、そして `use_item` の前のプレイヤーの現在位置（何かに乗っている間はどの位置でもよい）への `move_player_pos_rot` 1 つとその `client_tick_end` 以外がない場合です。ブロックまたはエンティティへの使用の後は、間に腕振りさえなければ 10 ティックの間そう見なします。回線で失われたパケットは後から再送されるためです。これは API 1.179 以降向けにビルドされたプラグインに限られ、`plugin.toml` の宣言は関係ありません。腕振りを省く場合は、その位置で代わりに `client_tick_end` を送ってください。プラグインがキャンセルした使用は、受け付けられたものとは数えません。設定するまでは無効で、再設定するか接続が閉じるまで保たれます。`PRIORITY_OBSERVE` の場合、またはこのプラグインが `connection_translate` で接続を取得していない場合は `denied`、play 以外と `closed`、`accepted`、認証プロバイダーの呼び出しでは `wrong_phase`、別の接続では `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.14 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_use_once(uint64_t ctx, uint64_t connection, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | このプラグインが取得した現在の接続。 |
| `on` | `bool` | 受け付けられた使用より後の使用を、クリックが終わるまで省くかどうか。 |

成功時は 0 を返します。

## connection_resend

変換されたクライアントに、すでに持っているチャンクとアイテムをもう一度送信します。リソースパックを受け入れたときなど、これ以降それらの見せ方が変わるクライアント向けです。呼び出しが成功すると、クライアントがチャンクを受け取るペースで、まだ届いていないチャンクが残した空きを使って、近いものから順に送信されます。インベントリと、開いているメニューのアイテムはすぐに送信されます。各チャンクは送信時点の内容を持つ `level_chunk_with_light` で、ほかのものと同じようにフレームとしてプラグインに届きます。その間もクライアントはチャンクを持ち続けるため、その中の変更や動きはこれまでどおり送信されます。いずれかの軸でプレイヤーから 33 を超えて離れたチャンクは再送されません。まだ残っている間に呼び出すと、最初からやり直します。`PRIORITY_OBSERVE` の場合、またはこのプラグインが `connection_translate` で接続を取得していない場合は `denied`、play 以外と `closed`、`accepted`、認証プロバイダーの呼び出しでは `wrong_phase`、別の接続では `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.16 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_resend(uint64_t ctx, uint64_t connection);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | このプラグインが取得した現在の接続。 |

成功時は 0 を返します。

## pack_registry_send

コンフィグレーション中のクライアントに、その Mod のデータパックレジストリを送ります。Mod が `RegistryDataLoader.SYNCHRONIZED_REGISTRIES` に追加するレジストリで、クライアントはどのサーバーからも送られることを前提としています。エントリは、有効なデータパックの `data/<namespace>/<folder>/` とその下のフォルダーにある `.json` ファイルです。ファイルの ID は `.json` を除いた `<namespace>:<path>` です。各 ID について最後のパックのファイルが使われ、クライアントは JSON を NBT にしたものを ID 順に受け取ります。null のフィールドは省かれます。送れないファイルはログに記録され、除外されます。JSON でないもの、リストに null を含むもの、1 MiB を超えるものです。ファイルがなければ、クライアントは空のレジストリを受け取ります。呼び出しが終わった後に、その呼び出しのカスタムペイロードと順番どおりに送られ、何度呼び出しても 1 回のコンフィグレーションにつき 1 回だけです。名前やフォルダーとして使えない場合は `bad_argument`、コンフィグレーション以外では `wrong_phase`、サーバー自身が送るレジストリには `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 420 | 1.22 | net | `modded_clients` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_pack_registry_send(uint64_t ctx, uint64_t connection, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* folder_ptr, size_t folder_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 接続。 |
| `registry` | `str` | レジストリの名前。例: `mymod:gem_type`。 |
| `folder` | `str` | 各名前空間の中のフォルダー。例: `mymod/gem_type`。 |

成功時は 0 を返します。

## connection_resend_chunk

変換されたクライアントに、すでに持っているチャンクを 1 つだけもう一度送信します。変更された内容よりもチャンクそのものを受け取るほうがよいクライアント向けです。たとえば 1.13.2 までのゲームは、`section_blocks_update` のブロックごとに光を自分で計算するため、地面よりずっと高い場所に大きな床ができると止まってしまいます。呼び出しが成功すると、そのチャンクは `connection_resend` が待たせているものより先に、まだ届いていないチャンクが残した空きを使って、呼び出し前の変更が光に反映されしだい、たいていは数 tick 以内に送信されます。送信時点の内容を持つ `level_chunk_with_light` で、ほかのものと同じようにフレームとしてプラグインに届きます。その間もクライアントはチャンクを持ち続けるため、その中の変更や動きはこれまでどおり送信されます。待っている間にもう一度要求されたチャンクは最大 2 回送信され、最後の 1 回には最後の呼び出しより前の変更がすべて含まれます。1,024 個が待っているときにさらに 1 つ要求すると、`connection_resend` と同じように、クライアントが持つすべてのチャンクが送信されます。クライアントが持っていないチャンクや、いずれかの軸でプレイヤーから 33 を超えて離れたチャンクについては何も送信されません。ワールドの外のチャンクでは `bad_argument` を返します。`PRIORITY_OBSERVE` の場合、またはこのプラグインが `connection_translate` で接続を取得していない場合は `denied`、play 以外と `closed`、`accepted`、認証プロバイダーの呼び出しでは `wrong_phase`、別の接続では `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 426 | 1.26 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_resend_chunk(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | このプラグインが取得した現在の接続。 |
| `chunk_x` | `i32` | チャンクの X 座標。ブロックの X を 16 で割って切り下げた値です。 |
| `chunk_z` | `i32` | チャンクの Z 座標。 |

成功時は 0 を返します。

## connection_resend_light

変換されたクライアントに、すでに持っているチャンクの一部のセクションの光をもう一度送信します。知らないブロックの代わりに別のブロックを見せているクライアント向けです。クライアントは変更されたブロックの周りの光を、見せられているブロックから自分で計算するため、光を出さないブロックとして見せたランプは暗いままになります。呼び出しが成功すると、呼び出しより前の変更をすべて光エンジンが取り込んだ時点で、たいていは次の tick に、それらのセクションの空の光とブロックの光を持つ `light_update` がクライアントに送信されます。ほかのものと同じようにフレームとしてプラグインに届きます。それまでに同じチャンクについて行われた呼び出しは、求められた最も低いセクションから最も高いセクションまでをまとめて一度に送信されます。光の計算が最初の要求に取りかかった後に求められた分は、その後にもう一度送信されます。クライアントが持っていないチャンクや、いずれかの軸でプレイヤーから 33 を超えて離れたチャンクについては何も送信されません。1,024 個のチャンクが光を待っているときにさらに 1 つ要求すると、`connection_resend` と同じように、クライアントが持つすべてのチャンクが送信されます。ワールドの外のチャンクの場合、または `highest_section` が `lowest_section` より低い場合は `bad_argument`、`PRIORITY_OBSERVE` の場合、またはこのプラグインが `connection_translate` で接続を取得していない場合は `denied`、play 以外と `closed`、`accepted`、認証プロバイダーの呼び出しでは `wrong_phase`、別の接続では `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 434 | 1.38 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_resend_light(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z, int32_t lowest_section, int32_t highest_section);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | このプラグインが取得した現在の接続。 |
| `chunk_x` | `i32` | チャンクの X 座標。ブロックの X を 16 で割って切り下げた値です。 |
| `chunk_z` | `i32` | チャンクの Z 座標。 |
| `lowest_section` | `i32` | 最も低いセクションの Y 座標。ブロックの Y を 16 で割って切り下げた値です。ワールドのすぐ下のセクションにも光があり、それより下は省かれます。 |
| `highest_section` | `i32` | 最も高いセクションの Y 座標。ワールドのすぐ上のセクションにも光があり、それより上は省かれます。 |

成功時は 0 を返します。

## net_payload_kind

現在の `config_task` または `message` の入力の種類を返す。ターゲットと入力バイト列は変わらない。プラグイン自身のペイロードまたはタスクのコールバック以外では `wrong_phase` を返す。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.150 | net | `modded_clients` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_net_payload_kind(uint64_t ctx, uint32_t* out);
```

結果: [`enum:NetPayloadKind`](types.md#netpayloadkind). この呼び出しの入力の種類。

## frame_next

同じ `frame` 呼び出しの中で、トランスレーターを待っている次のパケットへ進みます。Calcite は `batch_frames` で取得されたクライアントへ送るプレイパケットをためておき、遅くともティックの終わりにまとめて渡すため、1 回の呼び出しで多くのパケットに答えられます。前のパケットに対して行ったことは、そのままそのパケットへの答えになります。以後の `packet_read`、`packet_replace`、`packet_cancel`、`frame_replace`、`frame_emit` は次のパケットに対するもので、変更上限の 8 MiB も改めて全部使えます。この呼び出しで取れるものがなければ 0 を返します。まだ待っているものは別の呼び出しで届きます。ステータスはパケット本体の長さです。SDK の `connection_frames` は自動でこれを呼びます。serverbound または clientbound の `frame` 呼び出しの外では `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.181 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_frame_next(uint64_t ctx, uint64_t* out);
```

結果: `u64`. パケットのターゲット。`frame` 呼び出しのものと同じ形式で、なければ 0。

## connection_loads_pack

変換されたクライアントがリソースパックの読み込みを始めたこと、`on` がオフの場合は再び応答するようになったことを伝えます。このプラグインが提示するものでも、別のプラグインが `packet_send` で提示するものでも、Calcite 自身が提示しないすべてのパックが対象です。1.12.2 までのゲームはパックを読み込む間止まり、何も読まず keep-alive にも応答しないため、遅いコンピューターではそのせいで切断されてしまいます。オンにすると、クライアントは呼び出しの時点から `calcite.properties` の `resource-pack-load-seconds`（既定では 120）秒の間、何も応答しなくてもかまいません。クライアントがパックを受け入れると言ったときと、ダウンロードが終わったと言ったときにオンにしてください。古いゲームが読み込みを始めるのは後者のときです。前回からクライアントの送信を何も読んでいない場合、再びオンにしても何も起こりません。クライアントが再び応答したらすぐにオフにしてください。そうしないと、その後いなくなったクライアントが時間切れまで席を占めます。オフにすると、読み込み中のすべてのパックの時間が終わります。Calcite が 1.12.2 までのゲームに提示するパックについては、クライアントの応答を Calcite が自分で読みます。`PRIORITY_OBSERVE` の場合、またはこのプラグインが `connection_translate` で接続を取得していない場合は `denied`、設定とプレイ以外の状態、および `closed`、`accepted`、認証プロバイダーの呼び出しでは `wrong_phase`、別の接続では `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.183 | net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_connection_loads_pack(uint64_t ctx, uint64_t connection, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | このプラグインが取得した現在の接続。 |
| `on` | `bool` | クライアントがパックの読み込みを始めたか、再び応答するようになったか。 |

成功時は 0 を返します。

## channel_open

プレイ中のカスタムペイロードチャンネルを、呼び出しが終わったあとにいつでも開きます。`channel_register` のものと違い、いくつのプラグインでも同時に開けます。今ゲームにいるクライアントにも、あとから参加するクライアントにも `minecraft:register` で知らせ、クライアントがそこに送ったものは `client_payload` を発火します。無効化または再読み込みされたプラグインのチャンネルは手放されます。読み込み時にプラグインが登録したチャンネル、`minecraft:register`、`minecraft:unregister`、Velocity のものは `conflict` です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1504 | 1.900 | global, server, live | `modded_clients` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_channel_open(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `channel` | `str` | チャンネルの ID。 |

成功時は 0 を返します。

## channel_close

プラグインが `channel_open` で開いたチャンネルを手放します。どのプラグインも開いていなくなると、クライアントに知らせます。ただし、`channel_open_quietly` と `at_join` で開いているプラグインがあれば知らせません。`channel_open_quietly` で開いたチャンネルも手放し、その場合はどのクライアントにも知らせません。開いていないチャンネルでは何も変わりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1505 | 1.900 | global, server, live | `modded_clients` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_channel_close(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `channel` | `str` | チャンネルの ID。 |

成功時は 0 を返します。

## player_send_payload

プラグインが `channel_open` で開いたチャンネルで、呼び出しが終わったあとにプレイヤーへカスタムペイロードを送ります。`connection_info` が示すとおりクライアントがそのチャンネルを知らせていない場合や、その時点でプラグインが開いていない場合は破棄されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1506 | 1.900 | region, global, server, live | `modded_clients` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_send_payload(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `channel` | `str` | チャンネルの ID。 |
| `payload` | `bytes` | ペイロード。最大 1 MiB。 |

成功時は 0 を返します。

## connection_go_on

このプラグインが `connection_configured` または `login_profile` から待たせている接続を、次のティックの始まりに解放します。ほかに待たせているプラグインがなければ、クライアントは先へ進みます。`login_profile` の後は、待たせたハンドラーがもう一度イベントを受け取ります。このプラグインが待たせていない接続には何もしません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1642 | 1.900 | region, global, net, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_connection_go_on(uint64_t ctx, uint64_t connection);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 接続。 |

成功時は 0 を返します。

## connection_act

設定中またはプレイ中の接続に対して、次のティックの始まりに、呼び出した順で何かをします。`show_dialog` は `dialog`（サーバーにあるものの ID か、ダイアログ全体）を取り、なければ開いているものを閉じます。`store_cookie` は `key` と、最大 5120 のバイト配列の `value` を取ります。`ask_cookie` は `key` を取り、応答は `cookie_answer` で届きます。`show_links` は `links` を取り、それぞれに 0 から 9 の `type` か `name` と、`url` があります。`report_details` は `details`、つまりクライアントのクラッシュレポートに載せる、見出しごとの最大 32 個のテキストを取ります。`transfer` は `host` と `port` を取り、`player_transfer` は発火しません。`disconnect` はテキストコンポーネントの `reason` を取り、`player_kick` は発火しません。`payload` は、プラグインが `channel_open` で開いた `channel` とバイト配列の `payload` を取り、クライアントがそのチャンネルを知らせていなければ破棄されます。`reset_chat` は、設定中のクライアントに署名付きチャットを忘れさせます。`add_pack` は、リソースパックの `id`（4 つの整数で表した UUID）と `url`、必要なら `hash`、`required`、`prompt` を取り、クライアントがそれをどうしたかは `resource_pack_status` で届きます。`remove_pack` は `id` を取り、なければすべてのパックを外します。`transfer` と `disconnect` には `player_admin` も、`payload` には `modded_clients` も必要です。サーバーにないダイアログなど、結局できなかったことはログに記録されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1643 | 1.900 | region, global, net, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_connection_act(uint64_t ctx, uint64_t connection, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 接続。 |
| `act` | `str` | すること。ほかの語は `bad_argument` です。 |
| `with` | `bytes` | その操作が取るもの。NBT compound。 |

成功時は 0 を返します。

## connection_mods

`connection` のクライアントが入れていると言う mod を、`id` (String) と `properties` (Compound、ID ごとの String) を持つ compound の無名バイナリ NBT リストで返します。26.4 以降のクライアントは設定の始まりに送ります。何も送らなかったクライアントではリストは空ですが、mod がないという意味ではありません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1644 | 1.900 | net, region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_connection_mods(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 接続。 |

結果: `bytes`. compound の無名バイナリ NBT リスト。

## channel_open_quietly

`channel_open` と同じようにチャンネルを開きますが、クライアントへの知らせ方は Paper と同じです。開いたときも閉じたときも、誰にも知らせません。`at_join` を付けると、各クライアントに参加時に知らせます。設定中はブランドの直後、プレイ中はログインの直後に、それぞれ `minecraft:register` を 1 つ送ります。Paper は、プラグインが受信するチャンネルについてこうします。付けなければ、プラグインが送信だけに使うチャンネルと同じく、どのクライアントにも知らせません。どちらの関数で開いたものでも、プラグインがすでに開いているチャンネルに対して呼び出すと、クライアントへの知らせ方が変わります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1663 | 1.900 | global, server, live | `modded_clients` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_channel_open_quietly(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t at_join);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `channel` | `str` | チャンネルの ID。 |
| `at_join` | `bool` | 参加するクライアントに知らせるかどうか。 |

成功時は 0 を返します。
