---
title: 型
description: calcite_v1 の列挙型と一括レコードのレイアウト。
---

# 型

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

## 列挙型 {#enums}

列挙型は `u32` として ABI を渡ります。フラグ列挙型は列挙値のビット集合です。

### LogLevel

ログ行の重大度。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `trace` | 0 | 問題を追跡するための詳細。 |
| `debug` | 1 | デバッグ用の詳細。 |
| `info` | 2 | 通常の動作。 |
| `warn` | 3 | オペレーターが確認すべき内容。 |
| `error` | 4 | 何かが失敗した。 |

### GameMode

プレイヤーのゲームモード。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `survival` | 0 | サバイバルモード。 |
| `creative` | 1 | クリエイティブモード。 |
| `adventure` | 2 | アドベンチャーモード。 |
| `spectator` | 3 | スペクテイターモード。 |

### Registry

名前空間付き ID の解決先または登録先となるレジストリ。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `block` | 0 | ブロック。 |
| `item` | 1 | アイテム。 |
| `entity_type` | 2 | エンティティの種類。 |
| `block_entity_type` | 3 | ブロックエンティティの種類。 |
| `fluid` | 4 | 流体。 |
| `biome` | 5 | バイオーム。 |
| `dimension_type` | 6 | ディメンションの種類。 |
| `sound_event` | 7 | サウンドイベント。 |
| `particle_type` | 8 | パーティクルの種類。 |
| `mob_effect` | 9 | モブ効果。 |
| `enchantment` | 10 | エンチャント。 |
| `data_component_type` | 11 | データコンポーネント型と、その通信および NBT コーデック。 |
| `menu` | 12 | メニュー（画面）の種類。 |
| `recipe_type` | 13 | レシピの種類。 |
| `recipe_serializer` | 14 | レシピのシリアライザー。 |
| `command_argument_type` | 15 | コマンド引数の型。 |
| `damage_type` | 16 | ダメージの種類。 |
| `potion` | 17 | ポーション。 |
| `attribute` | 18 | エンティティの属性。 |
| `game_event` | 19 | スカルクの振動などのゲームイベント。 |
| `density_function` | 20 | ワールド生成の密度関数。 |
| `structure` | 21 | ワールド生成の構造物。 |
| `loot_table` | 22 | ルートテーブル。 |
| `dimension` | 23 | ディメンション（レベルステム）。 |
| `villager_profession` | 24 | 村人の職業。 |

### Heightmap

バニラの高さマップの種類。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `world_surface_wg` | 0 | 生成中の空気以外で最も高いブロック。 |
| `world_surface` | 1 | 空気以外で最も高いブロック。 |
| `ocean_floor_wg` | 2 | 生成中に移動を遮る最も高いブロック。 |
| `ocean_floor` | 3 | 移動を遮る最も高いブロック。 |
| `motion_blocking` | 4 | 移動を遮る、または流体を含む最も高いブロック。 |
| `motion_blocking_no_leaves` | 5 | `motion_blocking` と同じだが、葉を除く。 |

### BlockUpdate

ブロックの変更方法を、バニラの `setBlock` フラグで指定する。通常は `neighbors` と `clients` を併用する。 ビット集合です。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `neighbors` | 1 | 隣接ブロックを更新する。 |
| `clients` | 2 | 変更をクライアントに送信する。 |
| `invisible` | 4 | クライアントで再描画しない。 |
| `immediate` | 8 | クライアントですぐに再描画する。 |
| `known_shape` | 16 | 隣接ブロックの形状更新を省略する。 |
| `suppress_drops` | 32 | 置き換えられるブロックのドロップを抑止する。 |
| `move_by_piston` | 64 | ブロックはピストンで移動中。 |
| `skip_shape_update_on_wire` | 128 | 周囲のレッドストーンワイヤーの形状更新を省略する。 |
| `skip_block_entity_sideeffects` | 256 | 取り除かれるブロックエンティティは除去時の処理を実行しない。コンテナも中身をドロップしない。 |
| `skip_on_place` | 512 | 新しいブロックの `onPlace` を実行しない。 |

### Priority

同じイベントやパケットを処理するハンドラーの実行順。優先度が同じなら依存先を先に実行し、その後はプラグイン ID 順に実行する。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `early` | 0 | 最初に実行する。結果の変更やキャンセルが可能。 |
| `normal` | 1 | 既定の優先度。結果の変更やキャンセルが可能。 |
| `late` | 2 | `normal` の後。結果の変更やキャンセルが可能。 |
| `observe` | 3 | 最後に実行し、最終結果を参照する。結果は変更できない。 |

### PermissionDefault

権限プロバイダーによる上書きがない場合に、誰が権限ノードを持つか。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `everyone` | 0 | すべてのプレイヤー。 |
| `op_level_1` | 1 | レベル 1 以上のオペレーター。 |
| `op_level_2` | 2 | レベル 2 以上のオペレーター。 |
| `op_level_3` | 3 | レベル 3 以上のオペレーター。 |
| `op_level_4` | 4 | レベル 4 のオペレーター。 |
| `nobody` | 5 | 権限が付与されるまで誰も持たない。 |

### DataOwner

保存したレコードが属し、それと一緒に移動する対象（D36）。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `global` | 0 | プラグインのグローバルインスタンス。キーは 0。 |
| `player` | 1 | プレイヤー。プレイヤーハンドルで指定し、UUID で保存する。 |
| `entity` | 2 | エンティティ。エンティティハンドルで指定し、UUID で保存する。 |
| `chunk` | 3 | チャンクハンドルで指定するチャンク。リージョンの分割や結合に伴って移動する。 |
| `world` | 4 | ワールド。ワールドハンドルで指定する。 |

### Lifetime

保存したレコードの保持期間。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `saved` | 0 | 自動保存時とサーバー終了時にワールドと一緒に保存され、救出ジャーナルにも記録される。 |
| `session` | 1 | 所有者がいなくなるかサーバーが停止するまでメモリに保持され、ホット再起動でも引き継がれる。 |

### TaskOwner

予約タスクが追従する対象。発火時に所有者がいるリージョンで実行する。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `global` | 0 | グローバルインスタンス。キーは 0。 |
| `player` | 1 | プレイヤー。ログアウト時に破棄される。 |
| `entity` | 2 | エンティティ。削除時に破棄される。 |
| `chunk` | 3 | チャンク。アンロード時に破棄される。 |

### MessageTarget

メッセージの宛先。バリアで、送信者 ID の昇順、次に送信順で配信する（D50）。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `global` | 0 | プラグインのグローバルインスタンス。キーは 0。 |
| `player` | 1 | プレイヤーがいるリージョン。 |
| `entity` | 2 | エンティティがいるリージョン。 |
| `chunk` | 3 | チャンクが属するリージョン。 |

### ProviderMode

プロバイダーがゲームシステムを引き受ける方法。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `wrap` | 0 | 次のプロバイダーを包み、`provider_call_next` で呼び出せる。ラッパーは優先度順に合成する。 |
| `replace` | 1 | ターゲットのシステムを完全に置き換える。ターゲットごとに 1 つのプラグインだけが採用され、競合はログとオペレーター向けチャットで通知される。 |

### VirtualKind

パケットにのみ存在するオブジェクトの種類。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `fake_block` | 0 | 実際のブロックの代わりに表示されるブロック。 |
| `fake_entity` | 1 | パケットにのみ存在するエンティティ。ディスプレイエンティティも含む。 |
| `hologram` | 2 | 指定位置に浮かぶテキスト行。 |
| `boss_bar` | 3 | ボスバー。 |
| `scoreboard` | 4 | ワールドのスコアボードを変更せずに表示する、サイドバーの目標またはチーム。 |
| `tab_list` | 5 | プレイヤーの Tab リストに表示する仮想エントリ 1 件。 |
| `dialog` | 6 | ダイアログ画面。 |
| `camera` | 7 | プレイヤーの視点となるカメラの位置。 |
| `world_border` | 8 | そのプレイヤーにだけ表示されるワールド境界。 |

### FileOp

プラグイン自身のフォルダー内で行う非同期ファイル操作。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `read` | 0 | ファイル全体を読む。 |
| `write` | 1 | ファイルをアトミックに置き換える。 |
| `append` | 2 | ファイルの末尾に追記する。 |
| `delete` | 3 | ファイルを削除する。 |
| `list` | 4 | フォルダー内の名前を 1 行に 1 件ずつ列挙する。 |

### SocketKind

非同期ソケットの種類。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `tcp` | 0 | TCP 接続。 |
| `udp` | 1 | UDP ソケット。 |
| `websocket` | 2 | WebSocket 接続。 |

### ProtocolState

プロトコルの接続状態。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `handshake` | 0 | ハンドシェイク。 |
| `status` | 1 | ステータス問い合わせ。 |
| `login` | 2 | ログイン。 |
| `configuration` | 3 | コンフィギュレーション。 |
| `play` | 4 | プレイ。 |

### Direction

パケットが流れる方向。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `serverbound` | 0 | クライアントからサーバーへ。 |
| `clientbound` | 1 | サーバーからクライアントへ。 |

### CallKind

ホストがプラグインの `calcite_v1_on_call` を呼ぶ理由。入力があれば `invocation_input` で読む。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `event` | 0 | イベント。ターゲットはイベント ID。同じプラグインが同じイベントを複数の優先度で購読した場合に限り、上位 32 ビットに優先度に 1 を足した値が入る。入力はイベントフィールドを収めた NBT コンパウンド。 |
| `command` | 1 | コマンド。ターゲットはコマンドハンドルで、入力は NBT コンパウンド形式の引数。 |
| `task` | 2 | タスクが発火した。ターゲットは `task_schedule` に渡したコールバック番号で、入力はキャプチャしたデータ。 |
| `message` | 3 | メッセージを受信した。ターゲットはチャンネルで、入力はペイロード。 |
| `provider` | 4 | プロバイダー操作。ターゲットはプロバイダーハンドル。ただし `mob_ai` の `goal` 操作では `goal_add` が返したハンドル。操作と入力はプロバイダーの操作定義に従う。 |
| `service` | 5 | 別のプラグインがエクスポートされたサービスを呼んだ。ターゲットはサービスハンドル。入力はリトルエンディアン u32 の関数インデックス、1 バイトの長さとその長さのバイト列で表した呼び出し元のプラグイン ID、呼び出し元が渡した入力の順。サービスは処理の前に呼び出し元の ID を確認する。 |
| `async` | 6 | 非同期操作が完了した。ターゲットはコールバック番号。`async_result` で結果を読む。 |
| `packet` | 7 | 傍受したパケット。ターゲットは購読ハンドル。`packet_read` でパケットを読む。 |
| `config_task` | 8 | コンフィギュレーションタスクのステップ。ターゲットはタスクハンドル。開始時の入力は NUL 区切りのクライアントのチャンネル一覧で、空の場合もある。応答時の入力はプロトコル形式の文字列で表したチャンネルと、それに続くペイロード。 |
| `reload` | 9 | プラグインがホットリロードされた。新バージョンの `calcite_v1_on_load` が成功して処理を引き継いだ後に呼ばれる。ターゲットは 0、入力は置き換えられたバージョンを表す UTF-8。 |
| `rpc` | 10 | 管理サーバーのクライアントが `rpc_register` で登録したメソッドを呼んだ。ターゲットはメソッドハンドルで、入力はリクエストの `params` の JSON テキスト。パラメーターがなければ空。`invocation_output` で設定した結果は JSON テキストで、未設定なら `null` を返す。負のステータスはエラー -32603 を返し、最大 1 KiB の出力テキストを `data` に入れる。サービスの失敗と同様にプラグインの障害とはならない。パニックや予算切れで停止した場合は `data` なしで同じエラーを返す。 |
| `callback` | 11 | `callbacks` で指定されたカスタムブロックまたはエンティティ型のコールバック。この型を登録したプラグインで呼ばれる。ターゲットは型のレジストリエントリのハンドル。入力は `BlockCallback` または `EntityCallback` のビットを表すリトルエンディアン u32 と、そのコールバックが指定するレイアウト。ブロックまたはエンティティのリージョン内で、ティックスレッド上でティックの予算内で動く。プレイヤーが操作したときに `use`、`break`、`interact`、エンティティのターン終了時に `tick`、きっかけとなる処理の終了時にブロックの `neighbor`、`place`、`tick`、`random_tick` を発生順に実行する。`block_get`、`blocks_read`、`world_top_y` でリージョン内のブロックを読める。応答は空でもよい。`use` と `interact` は 1 バイトを返せる。値が 1 ならプラグインが処理済みで、テンプレート自身の処理は走らない。`neighbor`、`tick`、`random_tick`、`place` は 1 から 72000 ティックまでの遅延をリトルエンディアン u32 で返せる。その位置のブロックが同じ状態のままならティックを予約する。それ以外の応答は失敗となり、以降は何もしない。 |

### BlockCallback

カスタムブロックのコールバック。定義の `callbacks` に名前を指定し、各コールバックに 1 ビットを割り当てる。プラグインが処理するバニラのブロックメソッドを表す。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged`：隣のブロックが変化した。テンプレート自身の処理の後、ブロックが同じ状態のままなら実行する。入力は `BlockNeighborCall`。 |
| `tick` | 2 | `tick`：その位置に予約したティックが実行された。テンプレート自身の処理の後に実行する。入力は `BlockTickCall`。 |
| `random_tick` | 4 | `randomTick`：ブロックがランダムティックを受けた。そのブロックの状態はランダムティックの対象となる。テンプレート自身の処理の後に実行する。入力は `BlockTickCall`。 |
| `use` | 8 | `useWithoutItem` と `useItemOn`：プレイヤーがブロックを使った。テンプレート自身の処理より前に実行する。入力は `BlockUseCall`。 |
| `break` | 16 | `playerDestroy`：プレイヤーがブロックを壊した。テンプレート自身の処理の後に実行する。入力は `BlockBreakCall`。 |
| `place` | 32 | `onPlace`：ブロックが設置された。テンプレート自身の処理の後に実行する。入力は `BlockPlaceCall`。 |

### EntityCallback

カスタムエンティティ型のコールバック。定義の `callbacks` に名前を指定し、各コールバックに 1 ビットを割り当てる。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `tick` | 1 | テンプレート自身のティック処理の後に実行するティック。入力は `EntityTickCall`。 |
| `physics` | 2 | 移動と物理演算。入力は `EntityPhysicsCall`。現時点では呼ばれない。 |
| `collide` | 4 | 他のエンティティとの衝突。入力は `EntityCollideCall`。現時点では呼ばれない。 |
| `interact` | 8 | プレイヤーが操作したとき。テンプレート自身の処理より前に実行する。入力は `EntityInteractCall`。 |
| `hurt` | 16 | 被ダメージ。入力は `EntityHurtCall`。現時点では呼ばれない。 |

### GoalSelector

ゴールの編集がモブのどのゴールセレクターに対するものか。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `goals` | 0 | 行動目標の `goalSelector`。 |
| `targets` | 1 | ターゲット選択の `targetSelector`。 |

### GoalPhase

`mob_ai` の `goal` 操作で、モブのゴールセレクターがプラグインのゴールに要求する内容。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `can_use` | 0 | 実行を開始できるか。`canUse`。 |
| `can_continue` | 1 | 実行を継続できるか。`canContinueToUse`。 |
| `start` | 2 | 開始する。`start`。 |
| `stop` | 3 | 停止する。`stop`。 |
| `tick` | 4 | このティックで実行する。`tick`。 |

### MoveCause

プレイヤーが移動した理由。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `walk` | 0 | プレイヤー自身の移動。 |
| `teleport` | 1 | テレポート。 |
| `vehicle` | 2 | プレイヤーが乗っている乗り物。 |
| `pushed` | 3 | エンティティ、ピストン、水に押される。 |

### Adoption

ホット再起動がプレイヤーを引き継いだ方法。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `kept` | 0 | 同じ接続のままプレイ状態を維持する。 |
| `reconfigured` | 1 | 同じ接続のまま、再びコンフィギュレーションを通る。 |
| `transferred` | 2 | 転送で送り出され、新しい接続で戻った。 |

### Hand

操作に使う手。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `main` | 0 | メインハンド。 |
| `off` | 1 | オフハンド。 |

### Face

ブロックの面。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `down` | 0 | -Y。 |
| `up` | 1 | +Y。 |
| `north` | 2 | -Z。 |
| `south` | 3 | +Z。 |
| `west` | 4 | -X。 |
| `east` | 5 | +X。 |

### ClickAction

インベントリのクリックが行う動作。バニラのクリックの種類に対応する。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `pickup` | 0 | 拾うか置く。 |
| `quick_move` | 1 | Shift キーを押しながらクリックする。 |
| `swap` | 2 | ホットバーのスロットまたはオフハンドと交換する。 |
| `clone` | 3 | クリエイティブモードで中クリックして複製する。 |
| `throw` | 4 | ドロップする。 |
| `quick_craft` | 5 | スロットをまたいでドラッグする。 |
| `pickup_all` | 6 | ダブルクリックして集める。 |

### SpawnReason

エンティティがスポーンした理由。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `natural` | 0 | 自然スポーン。 |
| `spawner` | 1 | スポナーまたはトライアルスポナー。 |
| `spawn_egg` | 2 | スポーンエッグ。 |
| `breeding` | 3 | 繁殖。 |
| `command` | 4 | コマンド。 |
| `plugin` | 5 | プラグイン。 |
| `chunk_generation` | 6 | チャンク生成。 |
| `structure` | 7 | 構造物。 |
| `conversion` | 8 | 別のエンティティからの変化。たとえば村人ゾンビの治療。 |
| `other` | 9 | その他。 |

### WorldgenStage

ワールド生成プロバイダーが置き換えたり包んだりできるチャンク生成の段階。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `structure_starts` | 0 | 構造物の開始点を配置する。 |
| `biomes` | 1 | バイオームのバッファーを埋める。 |
| `terrain` | 2 | 基礎地形でブロック状態のバッファーを埋める。 |
| `surface` | 3 | 地表ルールを適用する。 |
| `carvers` | 4 | 洞窟や峡谷を掘る。 |
| `features` | 5 | 地物や構造物のパーツを配置する。 |
| `initial_mobs` | 6 | チャンクの最初のモブをスポーンする。 |

### PathType

経路探索でのブロックの扱い。バニラの `PathType` と同じ順序。括弧内は各値の既定のペナルティ。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `blocked` | 0 | `BLOCKED`、モブが通過できないブロック（-1）。 |
| `open` | 1 | `OPEN`、空気またはモブが通り抜けられるブロック（0）。 |
| `walkable` | 2 | `WALKABLE`、固体ブロックの上にあり、モブが立てる開けたブロック（0）。 |
| `walkable_door` | 3 | `WALKABLE_DOOR`（0）。 |
| `drop_down` | 4 | `DROP_DOWN`、トラップドア、スイレンの葉、または大きなドリップリーフ（0）。 |
| `powder_snow` | 5 | `POWDER_SNOW`（-1）。 |
| `on_top_of_powder_snow` | 6 | `ON_TOP_OF_POWDER_SNOW`、粉雪の上にある開けたブロック（0）。 |
| `fence` | 7 | `FENCE`、フェンス、塀、または閉じたフェンスゲート（-1）。 |
| `lava` | 8 | `LAVA`（-1）。 |
| `water` | 9 | `WATER`（8）。 |
| `water_border` | 10 | `WATER_BORDER`、水に隣接した開けたブロック（8）。 |
| `rail` | 11 | `RAIL`（0）。 |
| `unpassable_rail` | 12 | `UNPASSABLE_RAIL`（-1）。 |
| `fire_in_neighbor` | 13 | `FIRE_IN_NEIGHBOR`、火または溶岩に隣接した開けたブロック（8）。 |
| `fire` | 14 | `FIRE`、火、溶岩、マグマブロック、溶岩入りの大釜、または火のついた焚き火（16）。 |
| `damaging_in_neighbor` | 15 | `DAMAGING_IN_NEIGHBOR`、ダメージを与えるブロックに隣接した開けたブロック（8）。 |
| `damaging` | 16 | `DAMAGING`、サボテンまたはスイートベリーの低木（-1）。 |
| `door_open` | 17 | `DOOR_OPEN`（0）。 |
| `door_wood_closed` | 18 | `DOOR_WOOD_CLOSED`、手で開けられる閉じたドア（-1）。 |
| `door_iron_closed` | 19 | `DOOR_IRON_CLOSED`、手で開けられない閉じたドア（-1）。 |
| `breach` | 20 | `BREACH`、イルカが飛び出せる水面上の空気（4）。 |
| `leaves` | 21 | `LEAVES`（-1）。 |
| `sticky` | 22 | `STICKY`、ハチミツブロック（8）。 |
| `avoid_in_air` | 23 | `AVOID_IN_AIR`、カカオの実（0）。 |
| `damage_cautious` | 24 | `DAMAGE_CAUTIOUS`、ウィザーローズまたは鍾乳石（0）。 |
| `on_top_of_drop_down` | 25 | `ON_TOP_OF_DROP_DOWN`、落下可能なブロックの上にある開けたブロック（0）。 |
| `big_mobs_close_to_danger` | 26 | `BIG_MOBS_CLOSE_TO_DANGER`（4）。 |

### HitCooldown

ヒット時に対象のダメージクールダウンをどう扱うか。`combat` の `invulnerability` 操作の応答。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `ignore` | 0 | 何も起こらない。ヒットは無視される。 |
| `excess` | 1 | クールダウンを始めたヒットを上回る分のダメージだけを適用し、ノックバック、被ダメージアニメーション、新しいクールダウンは発生しない。 |
| `full` | 2 | 全ダメージを適用し、ノックバックと被ダメージアニメーションを実行して、新たなクールダウンを開始する。 |

### KnockbackKind

`combat` の `knockback` 操作で、対象を押すもの。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `hurt` | 0 | ダメージ自体のノックバック。ダメージ源から離れる方向または飛び道具の進行方向に 0.4。槍で突かれた場合も同じ。 |
| `attack` | 1 | 近接攻撃に伴う追加ノックバック。攻撃側の `attack_knockback`、武器、ダッシュ、ヤギやオウムガイの突進で生じる。 |
| `sweep` | 2 | 範囲攻撃が巻き込んだ各エンティティへの押し出し。 |
| `shield` | 3 | 盾で一部を防いだヒットがプレイヤーに与える押し出し。 |
| `projectile` | 4 | 矢やトライデントに武器が与えるノックバック。 |
| `explosion` | 5 | 爆発による押し出し。 |

### BlockRuleAction

ブロック自身の処理の代わりに行う動作。`BlockRuleAnswer` の `action` で指定する。

| 値 | 数値 | 意味 |
| --- | --- | --- |
| `vanilla` | 0 | 担当するプロバイダーがない場合と同様に、システム自身の処理を実行する。 |
| `keep` | 1 | 何も実行せず、ブロックをそのままにする。 |
| `set` | 2 | ブロックを応答の状態に変え、それ以外は何も実行しない。 |

## レイアウト {#layouts}

レイアウトは固定のリトルエンディアンレコードで、C、Calx、WASM で共通です。オフセットとサイズの単位はバイトです。

### Uuid

A UUID as its two halves, as Java's `UUID` holds it. 16 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | The most significant 64 bits. |
| `least` | `u64` | 8 | The least significant 64 bits. |

### BlockPos

A block position. 12 バイト、4 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | X. |
| `y` | `i32` | 4 | Y. |
| `z` | `i32` | 8 | Z. |

### Vec3

A position or vector. 24 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X. |
| `y` | `f64` | 8 | Y. |
| `z` | `f64` | 16 | Z. |

### Location

A world, a position and a rotation. 40 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `f64` | 8 | X. |
| `y` | `f64` | 16 | Y. |
| `z` | `f64` | 24 | Z. |
| `yaw` | `f32` | 32 | Yaw, in degrees. |
| `pitch` | `f32` | 36 | Pitch, in degrees. |

### BlockBox

A box of blocks, both corners inclusive. Bulk block buffers hold one `u32` state per block, in Y, then Z, then X order. 24 バイト、4 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | The lowest X. |
| `min_y` | `i32` | 4 | The lowest Y. |
| `min_z` | `i32` | 8 | The lowest Z. |
| `max_x` | `i32` | 12 | The highest X. |
| `max_y` | `i32` | 16 | The highest Y. |
| `max_z` | `i32` | 20 | The highest Z. |

### EntitySnapshot

An entity as it was when the call was made. 96 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `kind` | `u64` | 8 | The entity type's `registry_entry` handle. |
| `uuid_most` | `u64` | 16 | The most significant half of its UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of its UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `vx` | `f64` | 56 | Velocity along X, in blocks per tick. |
| `vy` | `f64` | 64 | Velocity along Y, in blocks per tick. |
| `vz` | `f64` | 72 | Velocity along Z, in blocks per tick. |
| `yaw` | `f32` | 80 | Yaw, in degrees. |
| `pitch` | `f32` | 84 | Pitch, in degrees. |
| `health` | `f32` | 88 | Health, or 0 for an entity that isn't living. |
| `flags` | `u32` | 92 | Bits: 1 on ground, 2 sneaking, 4 sprinting, 8 on fire, 16 invisible, 32 glowing, 64 living, 128 a player. |

### PlayerInfo

A player in the directory, as of the start of the tick. 88 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | The player's handle. |
| `world` | `u64` | 8 | The world they're in. |
| `uuid_most` | `u64` | 16 | The most significant half of their UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of their UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `game_mode` | `u32` | 56 | Their `GameMode`. |
| `ping_ms` | `u32` | 60 | Their latency, in milliseconds. |
| `name_len` | `u32` | 64 | How many bytes of `name` are used. |
| `name` | `u8[16]` | 68 | Empty if the name does not fit in 16 ASCII bytes. Use `player_name` for the full name. |
| `reserved` | `u32` | 84 | Zero. |

### ChunkSection

A 16x16x16 chunk section in bulk: runtime block-state IDs and biome indexes, as they cross the ABI once per section. 16648 バイト、4 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | Block-state IDs, at index `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | Biome runtime IDs per 4x4x4 cell, at index `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | How many states aren't air. The host recounts it on write. |
| `reserved` | `u32` | 16644 | Zero. |

### StageInfo

The chunk stage a worldgen invocation works on. 40 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `dimension` | `u64` | 8 | The dimension type's `registry_entry` handle. |
| `chunk_x` | `i32` | 16 | The chunk's X. |
| `chunk_z` | `i32` | 20 | The chunk's Z. |
| `min_y` | `i32` | 24 | The world's lowest block Y. |
| `height` | `i32` | 28 | The world's height in blocks. |
| `stage` | `u32` | 32 | The `WorldgenStage`. |
| `reserved` | `u32` | 36 | Zero. |

### Abilities

A player's abilities, as vanilla keeps them and sends them in its player abilities packet. 12 バイト、4 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 invulnerable, 2 flying, 4 may fly, 8 builds instantly (creative). |
| `fly_speed` | `f32` | 4 | Flying speed; vanilla's default is 0.05. |
| `walk_speed` | `f32` | 8 | Walking speed; vanilla's default is 0.1. |

### BlockTickCall

A custom block's `tick` or `random_tick` callback, after the 4-byte callback bit. 24 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |

### BlockNeighborCall

A custom block's `neighbor` callback, after the 4-byte callback bit. 40 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `source` | `u64` | 24 | The `registry_entry` handle of the block whose change this is, as vanilla's `neighborChanged` gets it. |
| `moved` | `u32` | 32 | 1 where a piston moved it, else 0. |
| `orientation` | `u32` | 36 | The index of the vanilla `Orientation` the update came with, `getIndex`, from 0 to 47, where the world has `redstone_experiments`; else 4294967295, `u32` max. |

### BlockUseCall

A custom block's `use` callback, after the 4-byte callback bit. 72 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `player` | `u64` | 24 | The player's handle. |
| `hand` | `u32` | 32 | 0 for the main hand, 1 for the off hand. |
| `face` | `u32` | 36 | The face clicked: 0 down, 1 up, 2 north, 3 south, 4 west, 5 east. |
| `flags` | `u32` | 40 | Bits: 1 sneaking, 2 an item in that hand. |
| `reserved` | `u32` | 44 | Zero. |
| `hit_x` | `f64` | 48 | Where the click hit, X. |
| `hit_y` | `f64` | 56 | Where the click hit, Y. |
| `hit_z` | `f64` | 64 | Where the click hit, Z. |

### BlockBreakCall

A custom block's `break` callback, after the 4-byte callback bit. 32 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The runtime block-state ID it had. |
| `player` | `u64` | 24 | The player's handle. |

### BlockPlaceCall

A custom block's `place` callback, after the 4-byte callback bit. 32 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `old` | `u32` | 24 | The runtime block-state ID it replaced. |
| `moved` | `u32` | 28 | 1 where a piston moved it, else 0. |

### EntityTickCall

A custom entity's `tick` callback, after the 4-byte callback bit. 48 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `ticks` | `u32` | 40 | How many ticks it has lived, this one included. |
| `reserved` | `u32` | 44 | Zero. |

### EntityInteractCall

A custom entity's `interact` callback, after the 4-byte callback bit. 56 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `player` | `u64` | 16 | The player's handle. |
| `hand` | `u32` | 24 | 0 for the main hand, 1 for the off hand. |
| `flags` | `u32` | 28 | Bits: 1 the point below is set, 2 sneaking. |
| `x` | `f64` | 32 | Where the player clicked on it, from its position, X. |
| `y` | `f64` | 40 | Where the player clicked on it, from its position, Y. |
| `z` | `f64` | 48 | Where the player clicked on it, from its position, Z. |

### EntityPhysicsCall

A custom entity's `physics` callback, after the 4-byte callback bit. Not called yet. 72 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `vx` | `f64` | 40 | Motion along X, in blocks per tick. |
| `vy` | `f64` | 48 | Motion along Y, in blocks per tick. |
| `vz` | `f64` | 56 | Motion along Z, in blocks per tick. |
| `flags` | `u32` | 64 | Bits: 1 on ground. |
| `reserved` | `u32` | 68 | Zero. |

### EntityCollideCall

A custom entity's `collide` callback, after the 4-byte callback bit. Not called yet. 32 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `other` | `u64` | 16 | The other entity's handle. |
| `other_kind` | `u64` | 24 | The other entity's type, its `registry_entry` handle. |

### EntityHurtCall

A custom entity's `hurt` callback, after the 4-byte callback bit. Not called yet. 40 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `damage_type` | `u64` | 16 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 24 | The attacker's handle, or 0 for none. |
| `amount` | `f32` | 32 | The damage. |
| `reserved` | `u32` | 36 | Zero. |

### DamageSource

What a hit's damage came from, as `combat` ops get it. 56 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 8 | The entity it's credited to, `getEntity`, as an entity handle; 0 for none. |
| `direct` | `u64` | 16 | The entity that dealt it, `getDirectEntity`, such as an arrow, as an entity handle; 0 for none. |
| `x` | `f64` | 24 | X of where it came from, `getSourcePosition`, where `flags` has 512. |
| `y` | `f64` | 32 | Y of where it came from. |
| `z` | `f64` | 40 | Z of where it came from. |
| `flags` | `u32` | 48 | Bits, from its damage type's tags: 1 bypasses armor, 2 bypasses effects, 4 bypasses resistance, 8 bypasses enchantments, 16 bypasses the damage cooldown, 32 a projectile, 64 an explosion, 128 no knockback, 256 scales with difficulty; and 512 it has a source position. |
| `reserved` | `u32` | 52 | Zero. |

### DamageIn

What `combat`'s `damage` op works from: vanilla's inputs to its armor, Resistance, protection and witch reductions, with what vanilla draws for them already drawn. 28 バイト、4 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The damage reaching armor, after the hurt's own changes and the damage cooldown. |
| `armor` | `f32` | 4 | The victim's armor after the hit's wear, its `armor` attribute rounded down, also where the damage bypasses armor. |
| `toughness` | `f32` | 8 | Its `armor_toughness` attribute after the hit's wear. |
| `armor_share` | `f32` | 12 | Where `flags` has 1, the share of the damage armor takes after the weapon's `armor_effectiveness` effects, from 0 to 1, as drawn; vanilla's armor formula applies otherwise. |
| `protection` | `f32` | 16 | The protection its enchanted equipment gives against the damage, as drawn; 0 where vanilla draws none, as where Resistance took all of it. |
| `resistance` | `i32` | 20 | The amplifier of its Resistance effect, -1 for none. |
| `flags` | `u32` | 24 | Bits: 1 `armor_share` holds the weapon's armor effectiveness, 2 the victim is a witch, 4 it hurt itself, 8 the damage type is in `#witch_resistant_to`. |

### CooldownIn

What `combat`'s `invulnerability` op works from: a hit and its victim's damage cooldown. 12 バイト、4 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The hit's damage, after the hurt's own changes. |
| `last_hurt` | `f32` | 4 | The damage of the hit that began the cooldown, `lastHurt`. |
| `cooldown` | `i32` | 8 | The ticks of cooldown left, `invulnerableTime`. |

### CooldownOut

What `combat`'s `invulnerability` op answers. 8 バイト、4 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | The `HitCooldown`. |
| `cooldown` | `i32` | 4 | For `full`, the cooldown to start, from 0 to 1200 ticks; vanilla's is 20. Ignored otherwise. |

### KnockbackIn

What `combat`'s `knockback` op works from: vanilla's inputs to its push, with the way vanilla draws for it already drawn. 48 バイト、8 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | How hard vanilla pushes before the victim's resistance: 0.4 for `hurt` and `sweep`, the attack's for `attack`, 0.5 for `shield`, six tenths of the weapon's knockback for `projectile`, and for `explosion`, how near its middle the victim is, times how much of the victim it sees, times its knockback multiplier, as a wind charge sets it. |
| `resistance` | `f64` | 8 | What the victim resists of it: its `knockback_resistance` attribute, or for `explosion` its `explosion_knockback_resistance` as the explosion's hurt left it. |
| `x` | `f64` | 16 | X of the way. For `hurt`, `attack`, `sweep` and `shield`, the way across it's pushed back from, as vanilla's `knockback` takes it, not a unit long; for `projectile`, the arrow's motion across; for `explosion`, a unit long away from the middle, or zero. |
| `y` | `f64` | 24 | Y of the way: for `explosion`, else 0. |
| `z` | `f64` | 32 | Z of the way. |
| `kind` | `u32` | 40 | The `KnockbackKind`. |
| `flags` | `u32` | 44 | Bits: 1 vanilla drew the way from the victim's random, as it does where the way it was given has `x * x + z * z` under 1.0E-5 and resistance leaves a push. |

### BlockRuleAnswer

What `block_rules`' `neighbor_changed` op answers. 8 バイト、4 バイト境界に整列。

| フィールド | 型 | オフセット | 意味 |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | The `BlockRuleAction`. |
| `state` | `u32` | 4 | For `set`, the runtime block-state ID the block becomes. Ignored otherwise. |
