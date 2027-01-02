---
title: calcite_v1 リファレンス
description: Calcite のプラグイン API の仕組み。呼び出し規約、バージョン管理、ケイパビリティ、ステータスと、関数グループごとのページ。
---

# calcite_v1 リファレンス

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

バージョン 1.193。定義元は [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml)、設計は [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md) にあります（D2274）。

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
| [コア](core.md) | ABI バージョン、機能、ケイパビリティ、エラー、ログ、現在の呼び出しの入出力。 |
| [サーバー、時刻、乱数](server.md) | ゲーム内時間、ティックの実時刻、プレイヤーディレクトリ、ブロードキャスト、プラグイン固有の決定的乱数ストリーム (D44)。 |
| [名前空間付き ID](id.md) | ロード時に名前空間付き ID を実行時ハンドルに解決します。プラグインのバイナリにバニラの数値 ID を埋め込まないため、Minecraft を更新しても再コンパイルは不要です。 |
| [テキスト](text.md) | テキストコンポーネントは、プロトコルと同じ NBT 形式で ABI を通じて受け渡しされます。 |
| [プレイヤー](player.md) | ハンドルで扱うプレイヤー。名前、位置、メッセージ、テレポート、ゲームモード、接続。 |
| [エンティティ](entity.md) | ハンドルで扱うエンティティと、エンティティのスナップショットの一括取得。 |
| [ワールド](world.md) | ワールド、高さマップ、サウンドとパーティクル、稼働中に作成するワールド。 |
| [ブロックとチャンク](block.md) | 単体、ボックス一括、チャンクセクション単位で扱うブロック状態と、ブロックエンティティの NBT。 |
| [インベントリとアイテム](inventory.md) | ハンドルで扱うインベントリ、仮想コンテナー、NBT 形式のアイテムスタック。 |
| [イベント関数](event.md) | イベントの購読、現在のイベントの変更とキャンセル、およびプラグイン定義のイベント。 |
| [コマンド](command.md) | ロード時の Brigadier コマンドツリー登録、送信者への返信、コンソールコマンドの実行。 |
| [権限](permission.md) | オペレーターレベルに応じた既定値を持つ権限ノードと、その確認。 |
| [永続データとセッションデータ](data.md) | プレイヤー、エンティティ、チャンク、ワールド、グローバルインスタンスごとにホストが管理する NBT レコード。ワールドに付随して保存し、復旧ジャーナルにも記録します (D36)。 |
| [設定](config.md) | プラグインの設定ファイル `config.toml`。 |
| [タスク](task.md) | 所有者に追従してリージョン間を移動する遅延タスクと繰り返しタスク。 |
| [メッセージ](message.md) | 同じプラグインのインスタンス間や別のプラグインに送るメッセージ。バリアで決まった順序で配信します (D16、D50)。 |
| [サービス](service.md) | あるプラグインがエクスポートし、他のプラグインが呼び出す型付きサービス。ネイティブでも WASM でも使えます。 |
| [カスタムレジストリ](registry.md) | プラグインは読み込み時に項目を登録します。同期レジストリの新しい ID は既存の ID の後に続きます。再読み込みの規則は `registry_register` と `recipe_register` を参照してください。 |
| [プロバイダー関数](provider.md) | ゲームシステムをラップまたは置き換えるクレームと、次のプロバイダーやバニラ実装の呼び出し。 |
| [ワールド生成](worldgen.md) | ワールド生成コンテキストにおけるチャンク段階のセクション、高さマップ、エンティティ、ブロックエンティティ。 |
| [仮想オブジェクト](virtual.md) | 指定したプレイヤーにパケットだけで表示するオブジェクト。 |
| [非同期 I/O](async.md) | ティック処理の外で行う I/O。完了は記録された入力としてティックに渡るため、`--replay` は外部環境なしで再現できます (D21)。 |
| [プロトコルと接続](net.md) | 生パケット、ハンドシェイク、カスタムペイロードチャンネル、構成タスク、レジストリの再マッピング、ログイン判定。生パケットの関数はプロトコルバージョンに固定されます。 |
| [管理 RPC](rpc.md) | プラグインが管理サーバーの JSON-RPC API に追加し、管理クライアントが呼び出すメソッド。 |
| [リソースパック](resource_pack.md) | サーバーの稼働中にプラグインが公開するパックと、プレイヤーがそれぞれをダウンロードするアドレス。 |
| [live インスタンス](live.md) | プラグインの live インスタンスが呼び出すもの。各関数は即座に作用し、前の関数がしたことが見えます。位置は、どのワールドのロード済みチャンクでもかまいません。スタックを受け取る、または返す場合、その形式は、アイテムの実行時 ID をリトルエンディアンの `u32` で、個数をリトルエンディアンの `i32` で、続いて、あればコンポーネントの変更を名前なしバイナリ NBT コンパウンドで表したものです。取り除いたものは `!` と ID で書きます。0 バイトは空のスタックです。エンコードできないコンポーネントは返すスタックから省かれ、登録されていないアイテムのスタックは空になります。x か z が 30,000,000 ブロック、y が 20,000,000 ブロックを超える位置と、496 段を超えて入れ子になった NBT は `bad_argument` です。別のプラグインが `world_guards_set` でプラグインから保護しているものは `conflict` を返し、何かが変わったかどうかを返す関数では false を返します。そこにあるこのプラグイン自身のエンティティとブロックは変更できますが、新しく置くことはできません。 |
| [データフォルダー](data_folder.md) | その場で読み書きする `plugins/` 内の 1 つのフォルダー。パスはこのフォルダーからの相対パスで、名前を `/` で区切ります。`plugin.toml` の `data_folder` がリストの場合、パスはフォルダー名で始まります。失敗した呼び出しは、ファイルや途中のフォルダーがなければ `not_found`、フォルダーの外のパスやシステムに拒否されたパスなら `denied`、呼び出し回数かバイト数の上限を超えると `budget_exceeded`、それ以外は `io_error` を返します。その後 `last_error` で理由を文章で取得できます。これらの呼び出しにかかった時間は、プラグインの予算に含まれません。 |
| [データフォルダー内のデータベース](database.md) | プラグインのデータフォルダーにある SQLite データベース。SQLite 自身のインターフェースと同じく、1 回の呼び出しで 1 つの操作をします。Java から変換したプラグインのように、独自のデータベースドライバーを持つコードのためのものです。`async_sql` のほうが簡単で、ティックを待たせません。SQL はフォルダーの外のファイルに届きません。`database_run` に単独で渡した `ATTACH` はフォルダー内のパスを受け付け、それ以外の `ATTACH` と `VACUUM INTO` が受け付けるのはメモリー内のデータベースだけです。どの呼び出しも応答を返し、応答はリトルエンディアンの 33 バイトで始まります。SQLite の結果コード (`i32`)、フラグ (`u8`。1 はトランザクションが開いていること、2 は、SQLite ならロックを待つところで呼び出しが失敗したこと。そのロックはプラグインの別の接続が持っている場合があります。4 は呼び出しがティックの外で続いていること)、`changes()`、`total_changes()`、最後に挿入した行の ID (各 `i64`)、エラーについての SQLite の文の長さ (`u32`) です。その文は応答の末尾にあります。SQLite のエラーもこの応答で返ります。失敗した呼び出しは、存在しないデータベースや文なら `bad_handle`、フォルダーの外のパスなら `denied`、データフォルダーの上限を超えると `budget_exceeded` を返します。これらの呼び出しにかかった時間は、プラグインの予算に含まれません。 |
| [ウェブページ](web.md) | リクエストを同じマシンのプログラムに渡すサーバー自身のポート上のパスと、プレイヤーのブラウザーがそれを開くアドレス。 |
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
| `budget_exceeded` | -15 | プラグインがティックやワールド生成の予算を超過したため、ホストが呼び出しを止めました。ほかのプラグインのコンテナやストレージへの呼び出しも、そのためのティック内の時間を使い切っているとこれを返します。相手のプラグインには問い合わせておらず、呼び出し側は処理を続けます。 |
| `protocol_mismatch` | -16 | プロトコルバージョンに依存する呼び出しが、サーバーのプロトコルバージョンやプラグインの `protocol` 範囲と一致しません。 |
| `io_error` | -17 | 非同期操作がプラグインの外部で失敗しました。原因はネットワーク、ディスク、データベースのいずれかです。 |
| `pending` | -18 | 非同期操作はまだ完了していません。 |
| `internal` | -19 | プラグインでは修正できない障害がホストで起きました。詳細はホストのログに記録されます。 |
| `service_failed` | -20 | `service_call` の呼び出し先サービスか `provider_call_next` の呼び出し先プロバイダーがパニック、トラップ、予算超過を起こしたか、1 MiB を超える応答を返しました。その処理は何も反映されません。コンテナやストレージについて問い合わせたプラグインが失敗した場合もこれになります。その場合は、失敗する前に何かを変更している可能性があります。 |

## スコープ {#scopes}

| スコープ | トークン値 | SDK 型 | 内容 |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | リージョンのティックです。イベント、プレイヤーコマンド、プレイヤー・エンティティ・チャンクのタスク、座標宛てのメッセージを処理します。リージョン内のビューはハンドラーが戻るまで有効です（D16、D50）。 |
| `global` | 2 | `GlobalCtx` | 単一スレッドで動くグローバルフェーズです。ロードとアンロード、`@every` タイマー、グローバルインスタンスへのメッセージ、コンソールコマンドを処理します。リージョンとはメッセージを通じてのみ通信します。 |
| `worldgen` | 3 | `WorldgenCtx` | チャンクのワーカースレッドで生成ステージやチャンクストレージの呼び出しを処理します。状態を持たず、ワールドシード、プラグイン、チャンク、ステージからシードを決めるため、順不同かつ並列に実行できます。 |
| `net` | 4 | `NetCtx` | 接続のネットワーク処理です。リージョンのティック前または外で、ステータスの ping、ログイン、設定、生パケット、カスタムペイロードを処理します。 |
| `storage` | 5 | `StorageCtx` | 固定されたプロバイダーインスタンスのストレージワーカーです。ストアハンドルは他の呼び出しでは無効です。 |
| `server` | 6 | `ServerCtx` | サーバー全体です。どのリージョンもティックしていない間に 1 つのスレッドで動きます。`whole_world` を付与されたプラグインのイベント、コマンド、タスク、メッセージ、非同期結果は、リージョンやグローバルの代わりにすべてこのスコープで実行されます。どのリージョンやワールドにいるオンラインプレイヤー、ブロック、エンティティも、このリージョン内のものとして扱われます。呼び出しが行った変更は、その後の読み取りに反映され、呼び出しが成功して戻った時点で適用されます。ロード、アンロード、プロバイダー、サービスは通常のスコープのままです。1.20 で追加されました。 |
| `live` | 7 | `LiveCtx` | プラグインの live インスタンス。サーバースレッド上で、サーバー自身のステップの間に実行します。`LiveCall`、またはプラグインのコールバックです。ワールドへの変更は即座に反映されます。`live` 権限が必要です。 |

## コンテキストトークン {#context-tokens}

コンテキストトークンはホストが呼び出しごとに発行する `u64` です。ビット 0～31 は呼び出しスロット、32～55 は通し番号、56～59 はスコープ（1 リージョン、2 グローバル、3 ワールド生成、4 ネットワーク、5 ストレージ、6 サーバー、7 live）、60～63 はフラグで、ビット 60 はロードフェーズを示します。すべての関数の第 1 引数です。実行中の呼び出し用にホストが発行したトークンと完全に一致しなければ `stale_context` になります。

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
| `filter` | 18 | いいえ | プラグインが対象とするエンティティ。読み込み時に作られます。 |

## 機能 {#features}

| 機能 | ビット | 導入バージョン | 内容 |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | ログ、時刻、ID、テキスト、プレイヤー、エンティティ、ワールド、ブロック、インベントリ、イベント、コマンド、権限、データ、設定、タスク、メッセージ。すべてのホストが備えています。 |
| `worldgen` | 1 | 1.0 | ワールド生成プロバイダーと、チャンク生成ステージのセクションを読み書きするワールド生成関数です。 |
| `dynamic_worlds` | 2 | 1.0 | 実行時にワールドを作成、アンロードします。カスタムの生成器とチャンクストレージが使えます。 |
| `custom_registries` | 3 | 1.0 | ワールドの読み込み前に、カスタムのブロック、ブロック状態、アイテム、データコンポーネント、エンティティ、ブロックエンティティ、流体、メニュー、レシピ、パーティクル、サウンドを登録します。 |
| `providers` | 4 | 1.0 | 置き換え可能なゲームシステムを登録します。モブ AI、経路探索、スポーン、戦闘、物理、ブロックルール、戦利品、レシピ、取引、チャンクストレージ、認証、権限、プレイヤー別の表示が含まれます。 |
| `virtual` | 5 | 1.0 | 指定したプレイヤーにパケットだけで表示するオブジェクトです。仮想ブロックとエンティティ、ホログラム、ボスバー、サイドバーのスコアボード、チーム、Tab リストのエントリ、カメラ、プレイヤー個別のワールド境界に対応します。他の種類は `unsupported` を返します。 |
| `async_io` | 6 | 1.0 | ティック外の HTTP、プラグインのフォルダー内のファイル、プラグインごとの SQLite データベース、ソケットです。結果は記録対象の入力としてティックに入ります（D21）。 |
| `raw_packets` | 7 | 1.0 | プロトコルバージョンに依存する生パケットとハンドシェイクへのアクセスです。使用するプラグインは `plugin.toml` に `protocol` 範囲を宣言します。 |
| `modded_clients` | 8 | 1.0 | クライアント MOD のサーバー側移植向けの設定タスク、カスタムペイロードチャンネル、接続単位のレジストリ再割り当てです。 |
| `services` | 9 | 1.0 | あるプラグインがエクスポートし、他のプラグインが呼び出すサービスです。ネイティブと WASM の間でも利用できます。 |
| `plugin_events` | 10 | 1.0 | あるプラグインが定義、発火し、他のプラグインが購読するイベントです。ネイティブと WebAssembly のプラグインが対応し、他のランタイムのプラグインは対応しません。 |
| `management_rpc` | 11 | 1.0 | プラグインが管理サーバーの JSON-RPC API に追加するメソッドです。 |
| `resource_packs` | 12 | 1.8 | サーバーの稼働中にプラグインが公開し、プレイヤーがサーバー自身のポートまたは運営者が設定したアドレスからダウンロードするリソースパック。 |
| `live` | 14 | 1.22 | live インスタンス。ワールド生成と生パケットの呼び出しを除く、プラグインの呼び出しの間で残るメモリと、ワールドを即座に読み取り変更する関数です。ネイティブプラグインだけが使えます。 |
| `feature_types` | 15 | 1.22 | データパックがワールド生成で使える、プラグインの地物タイプ。ビルド済みのネイティブライブラリでも使えます。 |
| `storage_jobs` | 17 | 1.44 | `storage_claim` プロバイダー用のジョブ。サーバーは、まもなく読むレコードをプロバイダーに伝え、渡された作業を別のスレッドで実行し、ほかに頼むことがない間に保守を頼みます。操作はストレージプロバイダーのガイドにあります。 |
| `data_folder` | 13 | 1.20 | プラグインがその場で読み書きする `plugins/` 内の 1 つのフォルダー。Java プラグインだったときに使っていたフォルダーなど。 |
| `web` | 16 | 1.28 | サーバー自身のポート、または運営者が設定したポートで公開し、同じマシンのプログラムが応答するウェブページ。`plugin-web=false` のサーバーにはありません。 |
| `complete_worldgen` | 18 | 1.132 | プラグインが 1 つの --render-generator と --check-generator でのみ利用できます。サーバーでは利用できません。 |

## 権限 {#capabilities}

プラグインは `plugin.toml` で権限を要求します。既定では運営者が `plugins/capabilities.toml` で拒否していない権限が付与されますが、`ore_settings`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate` と `pause_hold` は常にこのファイルで明示的に許可する必要があります。`require-trusted-plugins=true` の場合、要求時に付与される権限には他の操作は不要です。その他はこのファイルで明示的に許可するか、対象の権限が対応していれば `trusted-plugins` に登録します（D15、D2514）。

| 権限 | ビット | 要求で付与 | 許可する操作 |
| --- | --- | --- | --- |
| `events` | 0 | はい | イベントを購読し、その結果を変更します。 |
| `commands` | 1 | はい | コマンドを登録し、実行者に応答します。 |
| `world_write` | 2 | はい | ブロック、ブロックエンティティ、エンティティ、インベントリを変更します。 |
| `player_admin` | 3 | はい | プレイヤーをキック、転送し、ゲームモードや能力を変更し、権限を与えます。これには `/op` を含む Minecraft のすべてのコマンドの権限も含まれます。`require-trusted-plugins=true` の場合、Minecraft のコマンドのノードや `minecraft.commandblock` を true にしても、有効なのは `session_op` もあるプラグインが設定したときだけです。 |
| `persistence` | 4 | はい | ワールドデータの隣に永続データとセッションデータを保存します（D36）。 |
| `messaging` | 5 | はい | 他のプラグインへのメッセージ送信、プラグインイベントの定義、サービスのエクスポートと呼び出しを行います。 |
| `virtual` | 6 | はい | パケットだけで表示するオブジェクトや仮想コンテナをプレイヤーに表示します。 |
| `files` | 7 | はい | プラグイン自身のフォルダー内のファイルを読み書きします。 |
| `sqlite` | 8 | はい | プラグイン自身の SQLite データベースを使用します。 |
| `registries` | 9 | いいえ | カスタムコンテンツを登録します。保存されたワールドと、クライアントに必要な情報が変わります。また、プラグインがロードされている間ゲームのデータを変えるデータパックを追加します。 |
| `providers` | 10 | いいえ | ゲームシステムをラップまたは置き換えます。`require-trusted-plugins=true` の場合、パーミッションプロバイダーによる Minecraft のコマンドの許可は、プラグインに `session_op` もあるときだけ有効です。拒否は常に有効です。 |
| `dynamic_worlds` | 11 | いいえ | ワールドを作成、アンロードします。 |
| `console` | 12 | いいえ | コンソールとしてコマンドを実行します。また、コマンドを実行できる関数、構造物、ワールド生成を、プラグインが作るデータパックに入れます。 |
| `net_http` | 13 | いいえ | 他のホストに HTTP、HTTPS リクエストを送ります。 |
| `sockets` | 14 | いいえ | TCP、UDP、WebSocket 接続を開きます。 |
| `raw_packets` | 15 | いいえ | クライアントが送受信する生パケットの読み取り、変更、キャンセル、生パケットの送信、ハンドシェイクの変更を行います。 |
| `auth` | 16 | いいえ | 認証プロバイダーとしてログインを判定するか、プレイヤーを別の名前や UUID で参加させます。 |
| `modded_clients` | 17 | いいえ | カスタムペイロードのチャンネルと設定タスクを登録し、カスタムペイロードを送信し、接続ごとにレジストリ ID を再割り当てします。また、MOD 入りのクライアントだけに表示される `base` のないアイテムや、バニラのクライアントにはサーバーと異なる形で表示されるブロック、バニラの `template` と寸法が異なるエンティティを登録します。 |
| `session_op` | 18 | いいえ | オンラインプレイヤーのオペレーターレベルを切断まで上書きします。`require-trusted-plugins=true` のサーバーで、`player_set_permissions` により Minecraft のコマンドをプレイヤーに与えるときにも必要です。`require-trusted-plugins=true` の場合は、信頼済みプラグインでも明示的な許可が必要です。その場合、パーミッションプロバイダーによる Minecraft のコマンドの許可を有効にするのにも必要です。 |
| `management_rpc` | 19 | いいえ | 管理サーバーの JSON-RPC API にメソッドを登録します。クライアントは管理用シークレットで呼び出します。 |
| `moderation` | 20 | いいえ | プレイヤーの BAN を読み取り、作成し、条件付きで解除します。 |
| `mine_as_player` | 21 | いいえ | プレイヤーがブロックを採掘した後、サバイバルモードでの追加の採掘を要求します。`require-trusted-plugins=true` の場合は、信頼済みのプラグインにも明示的な許可が必要です。 |
| `protect_mining` | 22 | いいえ | ブロックが除去される前にプレイヤーの採掘を拒否します。`require-trusted-plugins=true` の場合は、信頼済みのプラグインにも明示的な許可が必要です。 |
| `action_audit` | 23 | いいえ | 操作記録からブロックエンティティとインベントリのデータを読み、シミュレーションの前に採掘を拒否できます。`require-trusted-plugins=true` の場合は、信頼済みのプラグインにも明示的な許可が必要です。 |
| `udp_listen` | 24 | いいえ | UDP データグラムを受信し、最近の送信元に返信します。`require-trusted-plugins=true` の場合は、信頼済みプラグインにも明示的な許可が必要です。 |
| `mine_from_origin` | 25 | いいえ | `try_break_as_player` で通常のリーチ外でも最初に採掘したブロックから 16 ブロック以内、または管理者がそのプラグインに設定した距離以内を対象にできます。`mine_as_player` も必要です。`require-trusted-plugins=true` の場合は、信頼済みのプラグインでも、両方に明示的な許可が必要です。 |
| `mining_observer` | 26 | いいえ | 採掘と周囲に表示されたブロックの履歴を件数を制限して読み取ります。厳格モードでは、信頼済みのプラグインにも明示的な許可が必要です。 |
| `visibility_control` | 27 | いいえ | リージョン内のプレイヤー 1 人の視界制限を一時的に強化します。厳格モードでは、信頼済みのプラグインにも明示的な許可が必要です。 |
| `whole_world` | 28 | いいえ | どの呼び出しからでも、サーバー上のすべてのプレイヤー、ブロック、エンティティに届きます。プラグインのイベント、コマンド、タスク、メッセージ、非同期結果は、どのリージョンもティックしていない間に 1 つのスレッドで `server` スコープとして実行されます。 |
| `live` | 31 | いいえ | 呼び出しの間もメモリを保持し、サーバースレッド上で、ティック予算の制限なしに、すべてのワールド、エンティティ、プレイヤーを即座に変更します。この権限を与えられていてもネイティブでないプラグインや、1.22 より前の SDK でビルドしたプラグインはロードされません。 |
| `hold_tick` | 30 | いいえ | Paper 用に書かれたコードのように、1 ティックに最大 5 秒かけられます。ほかのプラグインならティックの予算で止められるところです。サーバーは待ち、待ったことをログに書きます。`require-trusted-plugins=true` では、管理者の許可か信頼済みのプラグインであることが必要です。 |
| `data_folder` | 29 | いいえ | `plugin.toml` の `data_folder` で指定したフォルダー `plugins/<data_folder>/` を、その場で結果が返る呼び出しで読み書きします。`require-trusted-plugins=true` では、運営者の許可か、信頼済みのプラグインであることが必要です。 |
| `world_files` | 61 | いいえ | `world_file_open` で、サーバー上のすべてのワールドのファイルを読み取ります。全プレイヤーのインベントリ、エンダーチェスト、位置も含まれます。`require-trusted-plugins=true` では、運営者の許可か、信頼済みのプラグインであることが必要です。 |
| `server_log` | 62 | いいえ | サーバーがログに書いた行を、`log_lines` イベントですべて受け取ります。ログには、プレイヤーの IP アドレス、発言、実行したコマンド（その中のパスワードも含む）など、個人的な情報が入ることがあります。`require-trusted-plugins=true` では、運営者の許可か、信頼済みのプラグインであることが必要です。 |
| `tcp_listen` | 60 | いいえ | TCP ポートを開き、届いた接続を受け付けます。対象は `plugins/capabilities.toml` の `listen` が許可するものです。`require-trusted-plugins=true` の場合は、信頼済みプラグインにも明示的な許可が必要です。 |
| `web` | 32 | いいえ | 外部からのウェブリクエストを、それまで同じマシンからしか届かなかったプログラムに渡します。 |
| `reserved_loot` | 33 | いいえ | ルートテーブルに応じて未開封のチェストと樽を予約します。厳格モードでは、信頼済みのプラグインにも明示的な許可が必要です。 |
| `ore_settings` | 34 | いいえ | 次回起動時に使う `calcite.properties` の鉱石設定を 4 項目変更します。`require-trusted-plugins=false` でも、信頼済みのプラグインでも、所有者の明示的な許可が必要です。 |
| `pause_hold` | 35 | いいえ | 無人のサーバーでティックを継続します。信頼されたプラグインでも所有者の明示的な許可が必要です。拒否が優先されます。 |
| `broadcast_filter` | 36 | いいえ | `server_broadcast` が送るシステムメッセージとその権限や宛先を読み取り、配信を制御します。厳格モードでは信頼済みのプラグインでも明示的な許可が必要です。 |
| `recovery_read` | 37 | いいえ | 復旧用のスナップショットと復旧結果を読み取れます。どちらのモードでも、信頼済みのプラグインを含め、所有者の明示的な許可が必要です。拒否設定が優先されます。 |
| `recovery_history` | 38 | いいえ | 確定したインベントリの変更と死亡を監視できます。どちらのモードでも、信頼済みのプラグインを含め、所有者の明示的な許可が必要です。拒否設定が優先されます。 |
| `recovery_write` | 39 | いいえ | 現在の状態を確認してから復旧するよう要求できます。どちらのモードでも、信頼済みのプラグインを含め、所有者の明示的な許可が必要です。拒否設定が優先されます。 |
| `recovery_compensate` | 40 | いいえ | 復旧の書き込み権限を持つプラグインが補償を行えるようにします。どちらのモードでも、信頼済みのプラグインを含め、所有者の明示的な許可が必要です。拒否設定が優先されます。 |

### 権限別インポート {#imports-by-capability}

ここにある `calcite_v1` 関数をインポートする `plugin.wasm` は、対応する権限を `plugin.toml` で要求する必要があります。プラグインディレクトリは審査前に、アップロードのインポートをこの表と照合します。一覧にない関数に権限は不要です。

| 権限 | インポート |
| --- | --- |
| `events` | `event_subscribe`, `event_lookup`, `event_subscribe_filtered`, `event_set_required`, `event_levels` |
| `commands` | `command_register`, `command_add`, `command_remove` |
| `world_write` | `player_teleport`, `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect`, `entity_nbt_merge`, `block_set`, `blocks_write`, `block_entity_nbt_merge`, `chunk_section_write`, `inventory_set`, `team_create`, `team_remove`, `team_format`, `player_set_team`, `entity_remove_effect`, `player_heal`, `container_set_loot_table`, `player_merchant_reset`, `player_give_experience`, `player_set_food`, `world_set_border_size`, `world_set_border_center`, `world_set_pvp`, `world_set_spawning`, `world_set_difficulty`, `world_set_time`, `world_set_weather`, `terrain_request`, `world_restore`, `player_grant_sequence`, `player_grant_items`, `player_teleport_cost`, `player_equipment_effects`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`, `player_teleport_cost_points`, `player_give_levels`, `player_set_experience`, `block_decay_leaves`, `chunk_load`, `player_move_by`, `crafting_transfer`, `world_guards_read`, `player_merchant_preview`, `player_item_sequence`, `player_item_transaction`, `player_set_enchantment_seed`, `player_set_post_effects`, `player_change_post_effect`, `player_resend_post_effects`, `entity_swing`, `entity_hurt_animation`, `player_spin_attack`, `projectile_hit_entity`, `player_teleport_request`, `entity_nbt_remove`, `player_ally_rules`, `player_set_ally_rule`, `player_remove_ally_rule`, `entity_damage_with`, `world_set_void_damage`, `terrain_request_batch`, `entity_display_update`, `player_drop_slot`, `player_drop_stack`, `world_drop_item`, `world_feature_preview`, `world_set_game_rule`, `world_set_border_effects`, `scoreboard_change`, `player_advancement_change`, `menu_open`, `menu_close`, `menu_set_title`, `menu_set_property`, `player_select_slot`, `player_set_cooldown`, `recipe_add`, `recipe_remove`, `recipe_reset`, `recipe_book_change`, `menu_set_offers`, `entity_act`, `world_act`, `block_act`, `world_change`, `map_change`, `menu_leave`, `block_update`, `chunks_load`, `connection_go_on`, `connection_act`, `advancement_load`, `advancement_remove`, `player_add`, `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` |
| `player_admin` | `player_set_game_mode`, `player_kick`, `player_transfer`, `player_set_abilities`, `player_reconfigure`, `player_change_server`, `player_run_command`, `player_set_permissions`, `player_run_command_now`, `permission_answers` |
| `persistence` | `data_read`, `data_write`, `data_remove`, `player_data_read`, `player_data_write` |
| `messaging` | `event_define`, `event_fire`, `message_send_plugin`, `service_export`, `service_lookup`, `service_call`, `server_plugins`, `plugin_services`, `plugin_description` |
| `virtual` | `inventory_open_virtual`, `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `player_set_prefix`, `player_set_prefix_layer`, `player_open_book`, `inventory_track_virtual`, `inventory_edit_virtual`, `inventory_close_virtual`, `inventory_set_virtual_title`, `player_set_skin`, `player_reset_skin`, `inventory_set_virtual_interactive`, `player_set_suffix`, `pause_dialog_set`, `dialog_show`, `world_set_biome_remap`, `world_clear_biome_remap` |
| `files` | `async_file` |
| `sqlite` | `async_sql` |
| `registries` | `registry_register`, `block_states_register`, `recipe_register`, `data_pack_file`, `loot_table_add`, `data_pack_put`, `data_pack_read` |
| `providers` | `provider_claim`, `permission_invalidate`, `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target`, `mob_attack`, `goal_remove`, `goal_move`, `goal_add`, `path_malus_set`, `path_block_type_set`, `provider_claim_ops`, `worldgen_claim`, `brain_sensor_edit`, `brain_behavior_edit`, `worldgen_generator` |
| `dynamic_worlds` | `world_create`, `world_unload`, `storage_claim`, `world_open_state`, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_sync`, `world_snapshot`, `world_rollback`, `world_delete`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_size`, `storage_current_handle`, `world_template_list`, `world_regenerate`, `world_open`, `world_close`, `terrain_next`, `terrain_make`, `world_move_out`, `world_remove`, `world_clone` |
| `console` | `command_run_console`, `server_set_setting`, `command_run_now` |
| `net_http` | `async_http`, `player_profile_by_name`, `player_profile_by_uuid` |
| `sockets` | `async_socket`, `async_start_tls` |
| `raw_packets` | `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace`, `packet_intercept_for`, `connection_translate`, `frame_replace`, `frame_emit`, `connection_protocol_set`, `connection_disconnect`, `connection_set_encryption`, `connection_set_compression`, `connection_login_complete`, `registry_remap_fallback`, `connection_server_steers`, `connection_clicks_by_item`, `connection_use_once`, `connection_resend`, `connection_resend_chunk`, `connection_resend_light`, `frame_next`, `connection_loads_pack` |
| `auth` | `auth_complete` |
| `modded_clients` | `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `custom_payload_channel`, `pack_registry_send`, `recipe_stream`, `recipe_holders_stream`, `net_payload_kind`, `channel_open`, `channel_close`, `player_send_payload`, `channel_open_quietly` |
| `session_op` | `player_set_op_level`, `player_clear_op_level` |
| `management_rpc` | `rpc_register` |
| `moderation` | `player_ban_create`, `player_ban_read`, `player_ban_pardon`, `access_read`, `access_change` |
| `mine_as_player` | `try_break_as_player`, `break_blocks_as_player`, `break_batch_result` |
| `action_audit` | `world_changes_watch`, `world_changes_read` |
| `udp_listen` | `async_udp_listen` |
| `mining_observer` | `player_mining_views`, `mining_visibility_settings`, `mining_visibility_stats` |
| `visibility_control` | `player_visibility_profile`, `player_set_visibility_profile` |
| `whole_world` | `argument_look` |
| `live` | `live_event`, `live_block_get`, `live_blocks_read`, `live_block_set`, `live_block_break`, `live_block_update`, `live_signal`, `live_signal_set`, `live_tick_schedule`, `live_block_entity_read`, `live_block_entity_write`, `live_chunk_state`, `live_worlds`, `live_world`, `live_clip`, `live_collide`, `live_level_event`, `live_destroy_progress`, `live_sound`, `live_particles`, `live_game_event`, `live_explode`, `live_drops`, `live_loot`, `live_light`, `live_biome`, `live_survives`, `live_entities`, `live_entity`, `live_entity_by_uuid`, `live_entity_spawn`, `live_item_spawn`, `live_entity_remove`, `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_set`, `live_entity_read`, `live_entity_write`, `live_entity_kept`, `live_entity_keep`, `live_entity_client`, `live_entity_slot`, `live_entity_hurt`, `live_entity_ride`, `live_entity_riders`, `live_entity_stack`, `live_entity_stack_set`, `live_watchers`, `live_chunk_watchers`, `live_player`, `live_player_stack`, `live_player_stack_set`, `live_player_give`, `live_player_cooldown`, `live_player_grant`, `live_player_stat_add`, `live_player_using`, `live_menu_open`, `live_menu_slots`, `live_menu_slot`, `live_menu_number`, `live_menu_close`, `live_container`, `live_container_read`, `live_container_set`, `live_container_side`, `live_container_may`, `live_tag`, `live_resources`, `live_resource`, `live_item`, `live_burn_time`, `live_act`, `live_stack_encode`, `live_stack_decode`, `live_stack_json`, `live_may_build`, `live_craft`, `live_player_stacks`, `live_block_shape`, `live_block_entity_client`, `live_portal_exit`, `live_entity_effect`, `live_fluid_tick`, `live_scores`, `live_objective_add`, `live_score_set`, `live_player_stat_value`, `live_text_resolve`, `live_entity_level`, `live_entity_box`, `live_entity_seat`, `live_entity_held`, `live_entity_spawn_data`, `live_entity_numbered`, `live_entity_extra`, `live_entity_watch`, `live_block_projectile`, `live_entity_attacked`, `live_entity_event`, `live_tree`, `live_entity_through`, `live_dispense`, `live_entity_block_effects`, `live_may_build_as`, `live_block_boxes`, `live_may_use`, `live_entity_swing`, `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data`, `live_data_fix`, `live_block_placed`, `live_guarded`, `live_chunk_pause`, `live_storage_read`, `live_storage_move`, `live_entity_swing_animation`, `live_entity_get`, `live_entity_hurt_animation`, `live_minecart_explode`, `live_raider`, `live_raider_join`, `live_raider_leave`, `live_player_hook`, `live_hook_pull`, `live_hook_retrieve`, `live_craft_preview`, `live_item_info`, `live_fluid_info`, `live_sign_editor`, `live_sign_editor_set`, `live_explode_with_source`, `live_score_triggerable`, `live_score_set_triggerable`, `live_player_stack_cooldown`, `live_environment`, `live_environment_at`, `live_entity_sounds`, `live_clip_hits`, `live_entity_weapon`, `live_player_stat_edit`, `live_team`, `live_team_of`, `live_team_entry`, `live_team_members`, `live_team_edit`, `live_team_move`, `live_spawner`, `live_cart_spawner`, `live_spawner_edit`, `live_cart_spawner_edit`, `live_spawner_reset`, `live_cart_spawner_reset`, `live_trial_spawner`, `live_entity_active_item`, `live_actor_controls`, `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit`, `live_objective`, `live_objective_edit`, `live_score`, `live_score_edit`, `live_score_reset`, `live_equipment_apply`, `live_conversion_state`, `live_conversion_edit`, `live_mob_timer`, `live_mob_timer_set`, `live_creeper_fuse`, `live_creeper_fuse_edit`, `live_bee_timers`, `live_bee_timers_edit`, `live_explode_at`, `live_storage_slot_move`, `live_player_revoke`, `live_scoreboard_names`, `live_display_slot`, `live_objective_remove`, `live_team_page`, `live_entry_reset`, `live_item_storage_read`, `live_item_storage_move`, `live_mob_link`, `live_mob_link_set`, `live_mob_spot`, `live_mob_spot_set`, `live_raids`, `live_raid_heroes`, `live_raid_set` |
| `hold_tick` | `async_wait` |
| `data_folder` | `data_folder_read`, `data_folder_write`, `data_folder_append`, `data_folder_stat`, `data_folder_list`, `data_folder_make`, `data_folder_remove`, `data_folder_rename`, `database_open`, `database_close`, `database_run`, `database_prepare`, `database_step`, `database_reset`, `database_set`, `database_columns`, `database_copy`, `database_result`, `data_folder_space`, `data_folder_set_modified`, `world_folder_stat`, `world_folder_list`, `data_folder_read_part` |
| `world_files` | `world_file_open`, `world_file_read`, `world_file_close` |
| `tcp_listen` | `async_tcp_listen` |
| `web` | `web_route`, `web_url` |
| `ore_settings` | `ore_setting` |
| `pause_hold` | `server_pause_hold` |
| `recovery_read` | `recovery_query`, `recovery_result` |
| `recovery_history` | `recovery_watch` |
| `recovery_write` | `recovery_apply` |

## エクスポート {#exports}

| シンボル | C シグネチャ | 戻り値 | 内容 |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | プラグインのビルドに使った ABI バージョンを `major << 16 \| minor` で返します。 | 何よりも先に読み取ります。ホストとメジャーバージョンが異なるプラグインは、明確なメッセージを出して拒否します（D35）。 |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | 成功時はプラグインの ABI バージョン、テーブルが無効かメジャーバージョンが異なる場合は 0 です。 | ネイティブプラグイン専用です。プラグインにホストテーブルを渡し、SDK のネイティブシムはこれを保持して呼び出しに使います。ホストは `calx_init` の後、`on_load` の前に一度だけ呼びます。 ネイティブ専用です。 |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | 成功時は 0 以上です。負のステータスはロード失敗となり、ホストがログに記録します。 | ロードフェーズのグローバルコンテキストでプラグインを読み込みます。ここでコマンド、権限、イベント、レジストリ、プロバイダー、サービスを登録します。 |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | 成功時は 0 以上です。 | 再読み込み、ホットリスタートの引き継ぎ、停止の前に、グローバルコンテキストでプラグインをアンロードします。ホストのデータはホストに残ります。 |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | 成功時は 0 以上です。負のステータスは自動無効化の判定に使う障害として数えます（D25）。 | その他すべてのホストからプラグインへの呼び出しです。イベント、コマンド、タスク、メッセージ、プロバイダー操作、サービス、非同期処理の完了、パケット、設定タスクが含まれます。 |
