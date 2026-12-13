---
title: 仮想オブジェクト
description: ホログラム、ボスバー、偽のブロックなど、パケットの中だけに存在し、プラグインが選んだプレイヤーに表示されるオブジェクト。
---

# 仮想オブジェクト

仮想オブジェクトは、一部のプレイヤーに送られるパケットの中だけに存在します：本物の代わりに表示されるブロック、エンティティ、浮かぶテキスト、ボスバーなどです。サーバーはそのためのブロックやエンティティを保持せず、表示されたプレイヤーだけがそれを見ます。

ここに書かれたものはまだどれも動作しません。呼び出しにはホストが提供していない `virtual` 機能が必要で、どの呼び出しも `unsupported` を返します。そのため、このページには例がありません。使う前に `has_feature(FEATURE_VIRTUAL)` で確認してください。

## 呼び出し {#calls}

オブジェクトは非表示の状態で作成され、プレイヤーに 1 人ずつ表示し、全員に対して一度に破棄します。呼び出しには `virtual` 権限が必要です。この権限は要求すれば付与されます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `virtual_create(kind, spec)` | NBT コンパウンドから `VIRTUAL_KIND_*` の種類のオブジェクトを作成します。まだ誰にも表示されません。リージョンまたはグローバルインスタンス。 | `unsupported`。 |
| `virtual_update(object, spec)` | オブジェクトのフィールドの一部を変更し、それを見ているプレイヤーに再送信します。リージョンまたはグローバルインスタンス。 | `unsupported`。 |
| `virtual_show(object, player)` | 呼び出し元のリージョンにいるプレイヤーにオブジェクトを表示します。 | `unsupported`。 |
| `virtual_hide(object, player)` | 呼び出し元のリージョンにいるプレイヤーからオブジェクトを隠します。 | `unsupported`。 |
| `virtual_destroy(object)` | オブジェクトを見ているすべてのプレイヤーからオブジェクトを取り除きます。リージョンまたはグローバルインスタンス。 | `unsupported`。 |

まだホストにないもの：`virtual_create`、`virtual_update`、`virtual_show`、`virtual_hide`、`virtual_destroy`、`inventory_open_virtual`。これらは `unsupported` を返します。

## 種類 {#kinds}

| 種類 | 内容 |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | 本物の代わりに表示されるブロック。 |
| `VIRTUAL_KIND_FAKE_ENTITY` | エンティティ。ディスプレイエンティティを含みます。 |
| `VIRTUAL_KIND_HOLOGRAM` | ある位置に浮かぶテキストの行。 |
| `VIRTUAL_KIND_BOSS_BAR` | ボスバー。 |
| `VIRTUAL_KIND_SCOREBOARD` | サイドバー、名前の下、またはプレイヤーリストに表示するスコアボードの目的。 |
| `VIRTUAL_KIND_TAB_LIST` | タブリストのヘッダー、フッター、項目。 |
| `VIRTUAL_KIND_DIALOG` | ダイアログ画面。 |
| `VIRTUAL_KIND_CAMERA` | プレイヤーの視点となるカメラの位置。 |
| `VIRTUAL_KIND_WORLD_BORDER` | そのプレイヤーにだけ見えるワールドボーダー。 |

リファレンスには、各種類の `spec` のフィールドがまだ載っていません。

背後にブロックのないコンテナ画面は、[インベントリ](inventories.md)の `inventory_open_virtual` です。[プレイヤー](players.md)の `player_set_prefix` も `virtual` 権限を使い、こちらは現在動作します。

リファレンス（英語）：[仮想オブジェクト](../../../../../docs/plugins/api/virtual.md)。
