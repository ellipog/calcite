---
title: プロトコルと接続
description: calcite_v1 のネットワークグループの関数。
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

プラグインが組み立てたパケットを接続に送信します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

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
| 130 | 1.0 | region, global, net | `modded_clients` | `modded_clients` | プロトコルバージョンに非依存 |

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
| 134 | 1.0 | net, global | `auth` | `providers` | プロトコルバージョンに非依存 |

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

プラグインのクライアント向けパケット捕捉を 1 接続または全接続で切り替えます。全接続では今後の接続にも適用し、個別設定を消去します。初期状態では全接続で有効です。ロード中は全接続についてのみ呼び出せ、初期状態を設定します。ネットワーク呼び出しでは戻った後に送信するパケットに、それ以外では次のティックの開始時に適用します。このプラグインのクライアント向け捕捉でない購読や接続ハンドルでないキーは `bad_handle`、切断済みの接続は `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net | `raw_packets` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | `packet_intercept` が返すクライアント向けパケット捕捉。 |
| `connection` | `u64` | 接続ハンドル。0 は全接続。 |
| `on` | `bool` | その接続のパケットを捕捉するか。 |

成功時は 0 を返します。
