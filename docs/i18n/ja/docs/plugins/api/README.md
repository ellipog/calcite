---
title: calcite_v1 リファレンス
description: 唯一の定義 plugins/api/v1/calcite_v1.toml から生成した calcite_v1 プラグイン ABI。
---

# calcite_v1 リファレンス

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

バージョン 1.0。定義元は [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml)、設計は [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md) にあります（D2274）。

Calcite とプラグインの間の安定したフラットな ABI です。ネイティブプラグインは `calcite_v1_bind` に渡されたホストテーブルを使い、WASM プラグインは `calcite_v1` モジュールから同じ関数をインポートします。引数は単純な C と WASM の値に限られます。整数、浮動小数点数、64 ビットハンドル、コンテキストトークン、プラグイン自身のメモリを指すポインターと長さの組です。

## 呼び出し規約 {#calling-convention}

- すべての関数はコンテキストトークンを第 1 引数として受け取り、`i32` を返します。負の値は[ステータス](#statuses)です。0 以上は成功で、関数の仕様に従って 0、件数、真偽値、または結果のバイト数を返します。
- `bool` は 0 または 1 の `u32`、列挙型は `u32`、ハンドルとコンテキストトークンは `u64` です。
- `str`、`bytes`、レイアウトの引数は、プラグイン自身のメモリを指すポインターと長さです。`str` は UTF-8 です。レイアウトはレコードのリトルエンディアンのバイト列で、`layouts:` は複数のレコードを連結したものです。
- スカラー結果は最後に渡された出力ポインターに書き込みます。`str`、`bytes`、レイアウトの結果は、最後にポインターと容量で渡されたバッファに書き込みます。関数は結果の全長を返します。容量を超えると書き込まず、ホストがその呼び出しの間だけバイト列を保持します。呼び出し側はバッファを拡張し、元の処理を再実行せず `take_result` で読み取れます。SDK はこれを自動で行います。
- ネイティブプラグインは `calcite_v1_bind` に渡された `CalciteHostV1` テーブルを介して呼び出します。スロットは関数 ID 順に並び、第 1 引数はテーブルの `host` ポインターです。WASM プラグインは `calcite_v1` モジュールの各関数を名前でインポートします。SDK の `calcite.abi` モジュールはどちらも `calcite_v1_<name>` を呼びます。ネイティブシムはテーブル経由で定義し、`wasm32` ではインポートになります。
- ホストはプラグインの[エクスポート](#exports)だけを呼びます。プラグインは各呼び出しの入力を `invocation_input` で取得するため、ホストが勝手にプラグインのメモリに書き込むことはありません。
- ネイティブと WASM の呼び出しには同じチェックを行います。トークンが実行中の呼び出し用に発行されたものと完全に一致し、スコープが関数に適合し、必要ならロードフェーズであり、関数の機能と必要な権限が備わっていることを確認します。

## バージョン管理 {#versioning}

- メジャーバージョン N 向けにビルドしたプラグインは、同じメジャーバージョン N の全ホストでロードできます（D35）。ホストは先に `calcite_v1_plugin_abi` を読み、別のメジャーバージョンは明確なメッセージを出して拒否します。
- マイナーバージョンは関数、イベント、プロバイダー、列挙値、ステータス、機能、権限を追加するだけです。各項目には追加されたバージョンを記します。関数 ID に欠番はなく、再利用もしません。
- プラグインは `core` 以外の機能に依存する前に `has_feature` を確認します。新しいマイナーバージョンの関数は古いホストで `unsupported` を返します。ネイティブシムはテーブルの `fn_count`、`struct_size`、スロットポインターが NULL でないことを確認し、ホストは未知の WASM インポートを、その値を返すスタブにリンクします。
- プロトコルバージョンに依存すると明記された関数は生パケットを読み書きします。使用するプラグインは `plugin.toml` に `protocol` 範囲を宣言します。サーバーのプロトコルがその範囲外ならホストはロードを拒み、デフォルトでは `/upgrade` も続行しません。それ以外はバージョンに依存しません。ID は読み込み時に名前で解決し、プラグインに埋め込みません。

## ページ {#pages}

| ページ | 内容 |
| --- | --- |
| [Core](core.md) | The ABI version, features, capabilities, errors, logging, and the input and output of the current invocation. |
| [Server, time and randomness](server.md) | Game time, the tick's wall clock, the player directory, broadcasts and the plugin's own deterministic random streams (D44). |
| [名前空間付き ID](id.md) | ロード時に名前空間付き ID を実行時ハンドルに解決します。プラグインのバイナリにバニラの数値 ID を埋め込まないため、Minecraft を更新しても再コンパイルは不要です。 |
| [テキスト](text.md) | テキストコンポーネントは、プロトコルと同じ NBT 形式で ABI を通じて受け渡しされます。 |
| [Players](player.md) | Players by handle: names, locations, messages, teleports, game modes and connections. |
| [Entities](entity.md) | Entities by handle, and entity snapshots in bulk. |
| [Worlds](world.md) | Worlds, heightmaps, sounds and particles, and worlds made at run time. |
| [Blocks and chunks](block.md) | Block states one at a time and in bulk boxes and chunk sections, and block entity NBT. |
| [Inventories and items](inventory.md) | Inventories by handle, virtual containers, and item stacks as NBT. |
| [Events](event.md) | Subscribing to events, changing and cancelling the current one, and plugin-defined events. |
| [Commands](command.md) | Brigadier command trees registered at load, replies to senders, and console commands. |
| [Permissions](permission.md) | Permission nodes with defaults by op level, and checking them. |
| [Persistent and session data](data.md) | Host-owned NBT records per player, entity, chunk, world or the global instance, saved beside the world and in the rescue journal (D36). |
| [設定](config.md) | プラグインの設定ファイル `config.toml`。 |
| [Tasks](task.md) | Delayed and repeating tasks that follow their owner across regions. |
| [Messages](message.md) | Messages between a plugin's instances and to other plugins, delivered at the barrier in a fixed order (D16, D50). |
| [Services](service.md) | Typed services one plugin exports and others call, native or WASM alike. |
| [Custom registries](registry.md) | Append-only custom registry entries registered at load, before the world loads. |
| [Providers](provider.md) | Claiming game systems to wrap or replace, and calling the next provider or vanilla's. |
| [Worldgen](worldgen.md) | A chunk stage's sections, heightmaps, entities and block entities, in a worldgen context. |
| [Virtual objects](virtual.md) | Packet-only objects shown to chosen players. |
| [Async I/O](async.md) | Off-tick I/O whose completions enter the tick as recorded inputs, so `--replay` reproduces them without the outside world (D21). |
| [Protocol and connections](net.md) | Raw packets, the handshake, custom payload channels, configuration tasks, registry remapping and login decisions. Raw packet functions are protocol-pinned. |
| [Management RPC](rpc.md) | Methods a plugin adds to the management server's JSON-RPC API, which its clients call. |
| [イベント](events.md) | 全イベントとそのスコープ、フィールド。 |
| [プロバイダー](providers.md) | 置き換え可能な全ゲームシステムとその操作。 |
| [型](types.md) | 列挙型と一括レコードのレイアウト。 |

## ステータス {#statuses}

| ステータス | コード | 意味 |
| --- | --- | --- |
| `ok` | 0 | 呼び出しは成功しました。 |
| `bad_argument` | -1 | 引数が範囲外、列挙値が未定義、またはポインターと長さがプラグインのメモリ範囲外です。 |
| `bad_handle` | -2 | ハンドルが必要な箇所で null か、種別が違います。 |
| `stale_handle` | -3 | プレイヤーの退出、エンティティの削除、タスクの終了などで、ハンドルの世代がスロットと一致しなくなりました。 |
| `unsupported` | -4 | このホストは関数やその機能を提供していないか、関数は新しいマイナーバージョンで追加されました。先に `has_feature` を確認してください。 |
| `wrong_scope` | -5 | 現在のコンテキストトークンのスコープからは関数を呼べません。たとえばワールド生成ワーカーからリージョンの関数を呼んだ場合です。 |
| `wrong_phase` | -6 | この時点では関数を使えません。ワールドに先立つプラグインのロード中のみ有効なのにロードが終わった、`mob_ai` の `sense` のように読み取り専用の呼び出しで変更しようとした、またはプロバイダー呼び出しの外や同じ呼び出しの 2 回目に処理を渡そうとした場合です。 |
| `missing_capability` | -7 | 関数が必要とする権限がプラグインに付与されていません。 |
| `stale_context` | -8 | コンテキストトークンが実行中の呼び出しと一致しないか、呼び出しが終了してビューが失効しています。 |
| `not_found` | -9 | 名前で指定したものが存在しません。ID、ワールド、プレイヤー、サービス、保存レコードなどです。 |
| `denied` | -10 | 別のプラグインにテレポートをキャンセルされた、プレイヤーに権限がないなどの理由で、ホストが要求を拒否しました。 |
| `out_of_region` | -11 | 座標やエンティティが呼び出し元リージョンのチャンク外にあります。代わりにメッセージを送ってください。 |
| `conflict` | -12 | 名前、ID、または排他的プロバイダーの対象を別のプラグインが使用しています。 |
| `bad_utf8` | -13 | 文字列引数が有効な UTF-8 ではありません。 |
| `bad_layout` | -14 | 一括バッファの長さがレイアウトに合わないか、NBT のバイト列をデコードできません。 |
| `budget_exceeded` | -15 | プラグインがティックやワールド生成の予算を超過したため、ホストが呼び出しを止めました。 |
| `protocol_mismatch` | -16 | プロトコルバージョンに依存する呼び出しが、サーバーのプロトコルバージョンやプラグインの `protocol` 範囲と一致しません。 |
| `io_error` | -17 | 非同期操作がプラグインの外部で失敗しました。原因はネットワーク、ディスク、データベースのいずれかです。 |
| `pending` | -18 | 非同期操作はまだ完了していません。 |
| `internal` | -19 | プラグインでは修正できない障害がホストで起きました。詳細はホストのログに記録されます。 |
| `service_failed` | -20 | `service_call` の呼び出し先サービスか `provider_call_next` の呼び出し先プロバイダーがパニック、トラップ、予算超過を起こしたか、1 MiB を超える応答を返しました。その処理は何も反映されません。 |

## スコープ {#scopes}

| スコープ | トークン値 | SDK 型 | 内容 |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | リージョンのティックです。イベント、プレイヤーコマンド、プレイヤー・エンティティ・チャンクのタスク、座標宛てのメッセージを処理します。リージョン内のビューはハンドラーが戻るまで有効です（D16、D50）。 |
| `global` | 2 | `GlobalCtx` | 単一スレッドで動くグローバルフェーズです。ロードとアンロード、`@every` タイマー、グローバルインスタンスへのメッセージ、コンソールコマンドを処理します。リージョンとはメッセージを通じてのみ通信します。 |
| `worldgen` | 3 | `WorldgenCtx` | チャンクのワーカースレッドで生成ステージやチャンクストレージの呼び出しを処理します。状態を持たず、ワールドシード、プラグイン、チャンク、ステージからシードを決めるため、順不同かつ並列に実行できます。 |
| `net` | 4 | `NetCtx` | 接続のネットワーク処理です。リージョンのティック前または外で、ステータスの ping、ログイン、設定、生パケット、カスタムペイロードを処理します。 |

## コンテキストトークン {#context-tokens}

コンテキストトークンはホストが呼び出しごとに発行する `u64` です。ビット 0～31 は呼び出しスロット、32～55 は通し番号、56～59 はスコープ（1 リージョン、2 グローバル、3 ワールド生成、4 ネットワーク）、60～63 はフラグで、ビット 60 はロードフェーズを示します。すべての関数の第 1 引数です。実行中の呼び出し用にホストが発行したトークンと完全に一致しなければ `stale_context` になります。

## ハンドル {#handles}

ハンドルは `u64` です。ビット 0～31 はスロットのインデックス、32～55 はその世代、56～63 はハンドル種別です。0 は null ハンドルです。世代がスロットと一致しなくなったハンドルには `stale_handle` が返ります。`registry_entry` のインデックスは、パック検出中を除き、レジストリ内の実行時数値 ID です。一括バッファでは `u32` で渡します。パック検出中は、パック由来のレジストリのカスタム項目ではインデックスのビット 31 が立ちます。そのハンドルは `id_name` では有効です。読み込み後に名前を再解決して数値 ID を得てください。

| 種別 | コード | 保存可 | 意味 |
| --- | --- | --- | --- |
| `player` | 1 | はい | オンラインまたはサーバーが把握しているプレイヤー。 |
| `entity` | 2 | はい | 読み込み済みチャンク内のエンティティ。 |
| `world` | 3 | はい | 読み込み済みのワールド（ディメンション）。 |
| `chunk` | 4 | はい | チャンクデータやチャンクタスクに使うチャンク列。 |
| `inventory` | 5 | いいえ | コンテナやプレイヤーのインベントリ、または仮想コンテナ。 |
| `registry_entry` | 6 | はい | 今回のサーバー実行中に有効な項目です。パック検出中にビット 31 が立っている場合を除き、インデックスは実行時 ID です。読み込み後に名前を解決して最終 ID を得ます。 |
| `task` | 7 | はい | スケジュール済みのタスク。 |
| `scratch` | 8 | いいえ | 大きな結果を保持するホスト所有の一時バッファです。`scratch_read` でオフセットから分割して読み、`scratch_free` か呼び出しの終了で解放します。 |
| `connection` | 9 | いいえ | ハンドシェイク以降のクライアント接続です。ネットワーク呼び出しでは `0x0900000000000000`（種別 9、世代とスロットは 0）が現在の接続を指します。リージョンやグローバルの呼び出しには有効なハンドルが必要です。 |
| `config_task` | 10 | はい | プラグインが登録した設定タスク。 |
| `virtual_object` | 11 | はい | 指定したプレイヤーにパケットだけで表示するオブジェクト。 |
| `async_op` | 12 | はい | 実行中または完了済みの非同期 I/O 操作。 |
| `service` | 13 | はい | あるプラグインが他のプラグイン向けにエクスポートするサービス。 |
| `subscription` | 14 | はい | イベントまたはパケットの購読。 |
| `provider` | 15 | はい | ゲームシステムへの登録。 |
| `command` | 16 | はい | 登録済みのコマンド。 |
| `rpc_method` | 17 | はい | 管理サーバーの JSON-RPC API に登録されたメソッド。 |

## 機能 {#features}

| 機能 | ビット | 導入バージョン | 内容 |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | ログ、時刻、ID、テキスト、プレイヤー、エンティティ、ワールド、ブロック、インベントリ、イベント、コマンド、権限、データ、設定、タスク、メッセージ。すべてのホストが備えています。 |
| `worldgen` | 1 | 1.0 | ワールド生成プロバイダーと、チャンク生成ステージのセクションを読み書きするワールド生成関数です。 |
| `dynamic_worlds` | 2 | 1.0 | 実行時にワールドを作成、アンロードします。カスタムの生成器とチャンクストレージが使えます。 |
| `custom_registries` | 3 | 1.0 | ワールドの読み込み前に、カスタムのブロック、ブロック状態、アイテム、データコンポーネント、エンティティ、ブロックエンティティ、流体、メニュー、レシピ、パーティクル、サウンドを登録します。 |
| `providers` | 4 | 1.0 | 置き換え可能なゲームシステムを登録します。モブ AI、経路探索、スポーン、戦闘、物理、ブロックルール、戦利品、レシピ、取引、チャンクストレージ、認証、権限、プレイヤー別の表示が含まれます。 |
| `virtual` | 5 | 1.0 | 指定したプレイヤーにパケットだけで表示するオブジェクトです。仮想ブロックとエンティティ、ホログラム、ボスバー、サイドバーのスコアボード、チーム、Tab リストのエントリに対応します。他の種類と `inventory_open_virtual` は `unsupported` を返します。 |
| `async_io` | 6 | 1.0 | ティック外の HTTP、プラグインのフォルダー内のファイル、プラグインごとの SQLite データベース、ソケットです。結果は記録対象の入力としてティックに入ります（D21）。 |
| `raw_packets` | 7 | 1.0 | プロトコルバージョンに依存する生パケットとハンドシェイクへのアクセスです。使用するプラグインは `plugin.toml` に `protocol` 範囲を宣言します。 |
| `modded_clients` | 8 | 1.0 | クライアント MOD のサーバー側移植向けの設定タスク、カスタムペイロードチャンネル、接続単位のレジストリ再割り当てです。 |
| `services` | 9 | 1.0 | あるプラグインがエクスポートし、他のプラグインが呼び出すサービスです。ネイティブと WASM の間でも利用できます。 |
| `plugin_events` | 10 | 1.0 | あるプラグインが定義、発火し、他のプラグインが購読するイベントです。ネイティブと WebAssembly のプラグインが対応し、他のランタイムのプラグインは対応しません。 |
| `management_rpc` | 11 | 1.0 | プラグインが管理サーバーの JSON-RPC API に追加するメソッドです。 |

## 権限 {#capabilities}

プラグインは `plugin.toml` で権限を要求します。要求だけで付与されるものは追加の手続きが不要です。それ以外は運用者が `plugins/capabilities.toml` で付与する必要があります（D15）。

| 権限 | ビット | 要求で付与 | 許可する操作 |
| --- | --- | --- | --- |
| `events` | 0 | はい | イベントを購読し、その結果を変更します。 |
| `commands` | 1 | はい | コマンドを登録し、実行者に応答します。 |
| `world_write` | 2 | はい | ブロック、ブロックエンティティ、エンティティ、インベントリを変更します。 |
| `player_admin` | 3 | はい | プレイヤーをキック、転送し、ゲームモードや能力を変更します。 |
| `persistence` | 4 | はい | ワールドデータの隣に永続データとセッションデータを保存します（D36）。 |
| `messaging` | 5 | はい | 他のプラグインへのメッセージ送信、プラグインイベントの定義、サービスのエクスポートと呼び出しを行います。 |
| `virtual` | 6 | はい | パケットだけで表示するオブジェクトや仮想コンテナをプレイヤーに表示します。 |
| `files` | 7 | はい | プラグイン自身のフォルダー内のファイルを読み書きします。 |
| `sqlite` | 8 | はい | プラグイン自身の SQLite データベースを使用します。 |
| `registries` | 9 | いいえ | カスタムコンテンツを登録します。保存されたワールドと、クライアントに必要な情報が変わります。 |
| `providers` | 10 | いいえ | ゲームシステムをラップまたは置き換えます。 |
| `dynamic_worlds` | 11 | いいえ | ワールドを作成、アンロードします。 |
| `console` | 12 | いいえ | コンソールとしてコマンドを実行します。 |
| `net_http` | 13 | いいえ | 他のホストに HTTP、HTTPS リクエストを送ります。 |
| `sockets` | 14 | いいえ | TCP、UDP、WebSocket 接続を開きます。 |
| `raw_packets` | 15 | いいえ | クライアントが送受信する生パケットの読み取り、変更、キャンセル、生パケットの送信、ハンドシェイクの変更を行います。 |
| `auth` | 16 | いいえ | 認証プロバイダーとしてログインを判定します。 |
| `modded_clients` | 17 | いいえ | カスタムペイロードのチャンネルと設定タスクを登録し、カスタムペイロードを送信し、接続ごとにレジストリ ID を再割り当てします。また、MOD 入りのクライアントだけに表示される `base` のないアイテムや、バニラのクライアントにはサーバーと異なる形で表示されるブロックを登録します。 |
| `session_op` | 18 | いいえ | オンラインプレイヤーのオペレーターレベルを切断まで上書きします。信頼済みプラグインでも明示的な許可が必要です。 |
| `management_rpc` | 19 | いいえ | 管理サーバーの JSON-RPC API にメソッドを登録します。クライアントは管理用シークレットで呼び出します。 |

### 権限別インポート {#imports-by-capability}

ここにある `calcite_v1` 関数をインポートする `plugin.wasm` は、対応する権限を `plugin.toml` で要求する必要があります。プラグインディレクトリは審査前に、アップロードのインポートをこの表と照合します。一覧にない関数に権限は不要です。

| 権限 | インポート |
| --- | --- |
| `events` | `event_subscribe`, `event_lookup` |
| `commands` | `command_register` |
| `world_write` | `player_teleport`, `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect`, `entity_nbt_merge`, `block_set`, `blocks_write`, `block_entity_nbt_merge`, `chunk_section_write`, `inventory_set`, `team_create`, `team_remove`, `team_format`, `player_set_team`, `entity_remove_effect`, `player_heal`, `container_set_loot_table` |
| `player_admin` | `player_set_game_mode`, `player_kick`, `player_transfer`, `player_set_abilities` |
| `persistence` | `data_read`, `data_write`, `data_remove` |
| `messaging` | `event_define`, `event_fire`, `message_send_plugin`, `service_export`, `service_lookup`, `service_call` |
| `virtual` | `inventory_open_virtual`, `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `player_set_prefix` |
| `files` | `async_file` |
| `sqlite` | `async_sql` |
| `registries` | `registry_register`, `block_states_register` |
| `providers` | `provider_claim`, `permission_invalidate`, `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target`, `mob_attack`, `goal_remove`, `goal_move`, `goal_add`, `path_malus_set`, `path_block_type_set`, `provider_claim_ops` |
| `dynamic_worlds` | `world_create`, `world_unload` |
| `console` | `command_run_console` |
| `net_http` | `async_http` |
| `sockets` | `async_socket` |
| `raw_packets` | `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace`, `packet_intercept_for` |
| `auth` | `auth_complete` |
| `modded_clients` | `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap` |
| `session_op` | `player_set_op_level`, `player_clear_op_level` |
| `management_rpc` | `rpc_register` |

## エクスポート {#exports}

| シンボル | C シグネチャ | 戻り値 | 内容 |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | プラグインのビルドに使った ABI バージョンを `major << 16 \| minor` で返します。 | 何よりも先に読み取ります。ホストとメジャーバージョンが異なるプラグインは、明確なメッセージを出して拒否します（D35）。 |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | 成功時はプラグインの ABI バージョン、テーブルが無効かメジャーバージョンが異なる場合は 0 です。 | ネイティブプラグイン専用です。プラグインにホストテーブルを渡し、SDK のネイティブシムはこれを保持して呼び出しに使います。ホストは `calx_init` の後、`on_load` の前に一度だけ呼びます。 ネイティブ専用です。 |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | 成功時は 0 以上です。負のステータスはロード失敗となり、ホストがログに記録します。 | ロードフェーズのグローバルコンテキストでプラグインを読み込みます。ここでコマンド、権限、イベント、レジストリ、プロバイダー、サービスを登録します。 |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | 成功時は 0 以上です。 | 再読み込み、ホットリスタートの引き継ぎ、停止の前に、グローバルコンテキストでプラグインをアンロードします。ホストのデータはホストに残ります。 |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | 成功時は 0 以上です。負のステータスは自動無効化の判定に使う障害として数えます（D25）。 | その他すべてのホストからプラグインへの呼び出しです。イベント、コマンド、タスク、メッセージ、プロバイダー操作、サービス、非同期処理の完了、パケット、設定タスクが含まれます。 |
