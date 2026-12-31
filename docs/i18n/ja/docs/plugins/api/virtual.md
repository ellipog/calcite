---
title: 仮想オブジェクト
description: ワールドを変えずに、選んだプレイヤーにホログラムや偽のブロックなどのオブジェクトを表示します。
---

# 仮想オブジェクト

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

指定したプレイヤーにパケットだけで表示するオブジェクト。

## virtual_create

パケットだけで表現するオブジェクトを作成します。まだ誰にも表示されません。サーバーにないワールドには `not_found`、`mob_ai` の呼び出し中は `wrong_phase`、プラグインのオブジェクトが 4096 個を超える場合や、全プラグインのオブジェクトが共有する 128 MiB を超える場合は `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | オブジェクトの種類。 |
| `spec` | `bytes` | 内容を表す NBT コンパウンド。構造は仮想オブジェクトガイドの該当する種類の説明に従います。 |

結果: [`handle:virtual_object`](README.md#handles). オブジェクト。

## virtual_update

パケットだけで表現するオブジェクトを変更し、見えているプレイヤーに再送します。省いたフィールドは変わりません。ただし、ダイアログは仕様全体が置き換えられます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | オブジェクト。 |
| `spec` | `bytes` | 変更するフィールドを表す NBT コンパウンド。 |

成功時は 0 を返します。

## virtual_show

パケットだけで表現するオブジェクトをプレイヤーに表示します。もう一度表示しても何も起きません。1 人のプレイヤーに見せられる上限を超えた場合や、別のプレイヤーが見ているダイアログには `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | オブジェクト。 |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |

成功時は 0 を返します。

## virtual_hide

パケットだけで表現するオブジェクトをプレイヤーから隠します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | オブジェクト。 |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |

成功時は 0 を返します。

## virtual_destroy

パケットだけで表現するオブジェクトを破棄し、見えているすべてのプレイヤーから取り除きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | オブジェクト。 |

成功時は 0 を返します。

## pause_dialog_set

このプラグインがポーズ画面から表示するダイアログを、これから参加するプレイヤー向けに設定、または取り消します。クライアントは、ダイアログの `external_title` が付いたボタンか、クイックアクションのキーで、自分だけで開きます。データパックやほかのプラグインのダイアログもある場合は、1 つのボタンからすべてに進めます。誰も参加できないうちに `server_started` で設定し、ライブリロードで取り消された後にもう一度設定してください。バニラが読めないダイアログには `bad_argument`、サーバーの起動中でワールドのレジストリがまだないときは `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 512 | 1.136 | global, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_pause_dialog_set(uint64_t ctx, const uint8_t* dialog_ptr, size_t dialog_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `dialog` | `bytes` | ダイアログ。データパックのダイアログと同じフィールドを持つ、名前のない NBT compound です。空なら、なしにします。 |

成功時は 0 を返します。

## dialog_show

バニラの形式のダイアログをプレイヤーに表示します。すでに開いているものがあれば置き換えます。何がクリックされたかはプラグインに伝わりません。ボタンは、プレイヤーとしてコマンドを実行するなど、ダイアログに書かれたとおりに動きます。答えを受け取るには `virtual_create` の `dialog` を使ってください。バニラが読めないダイアログには `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 513 | 1.136 | region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_dialog_show(uint64_t ctx, uint64_t player, const uint8_t* dialog_ptr, size_t dialog_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `dialog` | `bytes` | ダイアログ。データパックのダイアログと同じフィールドを持つ、名前のない NBT compound です。 |

成功時は 0 を返します。
